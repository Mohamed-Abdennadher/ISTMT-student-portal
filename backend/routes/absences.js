import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import pool from '../config/db.js';
import { authenticateToken } from '../middleware/auth.js';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(__dirname, '../uploads/certificates/');
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'cert-' + req.user.matricule + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});
const upload = multer({ storage });

// GET /api/absences/me
router.get('/me', authenticateToken, async (req, res) => {
  if (!req.user.studentId) return res.status(403).json({ error: 'Not a student' });

  try {
    const [absences] = await pool.query(`
      SELECT 
        a.id, 
        a.date_absence, 
        a.justifie, 
        a.statut_justif,
        e.type_seance,
        m.nom as matiere_nom,
        j.statut as justif_statut
      FROM ABSENCES a
      JOIN EMPLOI_DU_TEMPS e ON a.emploi_id = e.id
      JOIN MATIERES m ON e.matiere_id = m.id
      LEFT JOIN JUSTIFICATIFS j ON j.absence_id = a.id
      WHERE a.student_id = ?
      ORDER BY a.date_absence DESC
    `, [req.user.studentId]);

    const formattedAbsences = absences.map(a => ({
      id: a.id,
      date_absence: a.date_absence ? a.date_absence.toISOString().split('T')[0] : '',
      justifie: a.justifie === 1 || a.justifie === true,
      statut_justif: a.statut_justif,
      justif_statut: a.justif_statut || null,
      emploi_du_temps: {
        type_seance: a.type_seance,
        matiere: { nom: a.matiere_nom }
      }
    }));

    res.json(formattedAbsences);
  } catch (error) {
    console.error('Absences Fetch Error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/absences/:id/justificatifs
router.post('/:id/justificatifs', authenticateToken, upload.single('certificate'), async (req, res) => {
  if (!req.user.studentId) return res.status(403).json({ error: 'Not a student' });

  const absenceId = req.params.id;
  const { motif } = req.body;
  
  if (!req.file) {
    return res.status(400).json({ error: 'No certificate uploaded' });
  }

  const fileUrl = `/uploads/certificates/${req.file.filename}`;

  try {
    const [abs] = await pool.query('SELECT id FROM ABSENCES WHERE id = ? AND student_id = ?', [absenceId, req.user.studentId]);
    if (abs.length === 0) return res.status(404).json({ error: 'Absence not found' });

    const justifId = uuidv4();
    await pool.query(
      'INSERT INTO JUSTIFICATIFS (id, absence_id, motif, file_url, statut, submitted_at) VALUES (?, ?, ?, ?, "En attente de validation", NOW())',
      [justifId, absenceId, motif || 'Maladie', fileUrl]
    );

    await pool.query(
      'UPDATE ABSENCES SET statut_justif = "en_cours", justifie = 0 WHERE id = ?',
      [absenceId]
    );

    res.status(201).json({ 
      id: justifId,
      statut: "En attente de validation"
    });
  } catch (error) {
    console.error('Absence Justify Error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ─── ADMIN ENDPOINTS ─────────────────────────────────────────────────────────

// GET /api/absences
router.get('/', authenticateToken, async (req, res) => {
  try {
    const [absences] = await pool.query(`
      SELECT 
        a.id, 
        a.date_absence, 
        a.justifie, 
        a.statut_justif,
        s.nom AS student_nom,
        s.prenom AS student_prenom,
        s.cin AS student_cin,
        e.type_seance,
        e.professeur AS nom_professeur,
        j.id AS justif_id,
        j.motif AS justif_motif,
        j.file_url AS justif_file_url
      FROM ABSENCES a
      JOIN STUDENTS s ON a.student_id = s.id
      JOIN EMPLOI_DU_TEMPS e ON a.emploi_id = e.id
      LEFT JOIN JUSTIFICATIFS j ON j.absence_id = a.id
      ORDER BY a.date_absence DESC
    `);

    const formatted = absences.map(a => ({
      id: a.id,
      dateAbsence: a.date_absence ? a.date_absence.toISOString().split('T')[0] : '',
      justifie: a.justifie === 1 || a.justifie === true,
      statutJustif: a.statut_justif,
      student: {
        nom: a.student_nom,
        prenom: a.student_prenom,
        cin: a.student_cin,
      },
      emploi: {
        typeSeance: a.type_seance,
        nomProfesseur: a.nom_professeur,
      },
      justificatif: a.justif_id ? {
        id: a.justif_id,
        motif: a.justif_motif,
        fileUrl: a.justif_file_url,
      } : null
    }));

    res.json(formatted);
  } catch (error) {
    console.error('Admin Absences Fetch Error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/absences/:id/justificatif/:jId/status
router.post('/:id/justificatif/:jId/status', authenticateToken, async (req, res) => {
  const { id, jId } = req.params;
  const { statutAbsence, statutJustif } = req.body;

  if (!statutAbsence || !statutJustif) {
    return res.status(400).json({ error: 'statutAbsence and statutJustif are required.' });
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    await connection.query(
      'UPDATE JUSTIFICATIFS SET statut = ?, updated_at = NOW() WHERE id = ? AND absence_id = ?',
      [statutJustif, jId, id]
    );

    const isJustified = statutAbsence === 'justifiée' ? 1 : 0;
    await connection.query(
      'UPDATE ABSENCES SET statut_justif = ?, justifie = ? WHERE id = ?',
      [statutAbsence, isJustified, id]
    );

    await connection.commit();
    res.json({ success: true });
  } catch (error) {
    await connection.rollback();
    console.error('Absence Justificatif Status Update Error:', error);
    res.status(500).json({ error: 'Server error' });
  } finally {
    connection.release();
  }
});

export default router;
