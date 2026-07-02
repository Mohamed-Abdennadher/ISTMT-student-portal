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

// Multer config for medical certificates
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

// Helper to get student's active group
const getStudentGroupId = async (studentId) => {
  const [rows] = await pool.query(
    'SELECT groupe_id FROM student_groupe WHERE student_id = ? ORDER BY assigned_at DESC LIMIT 1',
    [studentId]
  );
  return rows.length > 0 ? rows[0].groupe_id : null;
};

// GET /api/academic/schedule
router.get('/schedule', authenticateToken, async (req, res) => {
  if (!req.user.studentId) return res.status(403).json({ error: 'Not a student' });

  try {
    const groupeId = await getStudentGroupId(req.user.studentId);
    if (!groupeId) return res.json([]); // No group assigned
    
    const [schedule] = await pool.query(`
      SELECT 
        e.id, 
        e.jour_semaine as day, 
        e.heure_debut as timeStart, 
        e.heure_fin as timeEnd, 
        e.nom_professeur as teacher, 
        e.salle as room, 
        e.type_seance as type,
        m.nom as subjectName
      FROM emploi_du_temps e
      JOIN matieres m ON e.matiere_id = m.id
      WHERE e.groupe_id = ?
    `, [groupeId]);

    // Format schedule times from HH:mm:ss to HH:mm
    const formattedSchedule = schedule.map(s => ({
      ...s,
      timeStart: s.timeStart ? s.timeStart.substring(0, 5) : '',
      timeEnd: s.timeEnd ? s.timeEnd.substring(0, 5) : ''
    }));

    res.json(formattedSchedule);
  } catch (error) {
    console.error('Schedule Fetch Error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/academic/absences
router.get('/absences', authenticateToken, async (req, res) => {
  if (!req.user.studentId) return res.status(403).json({ error: 'Not a student' });

  try {
    const [absences] = await pool.query(`
      SELECT 
        a.id, 
        a.date_absence as date, 
        a.justifie as justified, 
        a.statut_justif as status,
        e.type_seance as type,
        m.nom as subjectName,
        m.code as subjectCode
      FROM absences a
      JOIN emploi_du_temps e ON a.emploi_id = e.id
      JOIN matieres m ON e.matiere_id = m.id
      WHERE a.student_id = ?
      ORDER BY a.date_absence DESC
    `, [req.user.studentId]);
    res.json(absences);
  } catch (error) {
    console.error('Absences Fetch Error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/academic/absences/justify
router.post('/absences/justify', authenticateToken, upload.single('certificate'), async (req, res) => {
  if (!req.user.studentId) return res.status(403).json({ error: 'Not a student' });

  const { absenceId, motif } = req.body;
  
  if (!req.file) {
    return res.status(400).json({ error: 'No certificate uploaded' });
  }

  const fileUrl = `/uploads/certificates/${req.file.filename}`;

  try {
    // Check if absence belongs to student
    const [abs] = await pool.query('SELECT id FROM absences WHERE id = ? AND student_id = ?', [absenceId, req.user.studentId]);
    if (abs.length === 0) return res.status(404).json({ error: 'Absence not found' });

    // Insert Justificatif
    const justifId = uuidv4();
    await pool.query(
      'INSERT INTO justificatifs (id, absence_id, motif, file_url, statut, submitted_at) VALUES (?, ?, ?, ?, "pending", NOW())',
      [justifId, absenceId, motif || 'Certificat médical', fileUrl]
    );

    // Update Absence
    await pool.query(
      'UPDATE absences SET statut_justif = "en_cours", justifie = 0 WHERE id = ?',
      [absenceId]
    );

    res.json({ status: 'pending_review' });
  } catch (error) {
    console.error('Absence Justify Error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/academic/courses
router.get('/courses', authenticateToken, async (req, res) => {
  if (!req.user.studentId) return res.status(403).json({ error: 'Not a student' });

  try {
    // Get student's specialite_id via group or direct if we stored it
    // According to ER diagram, we go: STUDENTS -> STUDENT_GROUPE -> GROUPES -> specialite_id
    const groupeId = await getStudentGroupId(req.user.studentId);
    if (!groupeId) return res.json([]);
    
    const [groups] = await pool.query('SELECT specialite_id FROM groupes WHERE id = ?', [groupeId]);
    if (groups.length === 0) return res.json([]);
    const specialiteId = groups[0].specialite_id;

    // Fetch courses for this specialite
    const [courses] = await pool.query(`
      SELECT 
        c.id, 
        c.titre as title, 
        c.type_ressource as type, 
        c.file_url as url, 
        c.taille_mo as size,
        m.nom as subjectName,
        m.code as subjectCode
      FROM cours_ressources c
      JOIN matieres m ON c.matiere_id = m.id
      WHERE m.specialite_id = ?
      ORDER BY c.uploaded_at DESC
    `, [specialiteId]);

    // Fetch library references
    const [library] = await pool.query(`
      SELECT * FROM bibliotheque WHERE specialite_id = ?
    `, [specialiteId]);

    res.json({ courses, library });
  } catch (error) {
    console.error('Courses Fetch Error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/academic/results
router.get('/results', authenticateToken, async (req, res) => {
  if (!req.user.studentId) return res.status(403).json({ error: 'Not a student' });

  try {
    const [results] = await pool.query(`
      SELECT 
        r.id, 
        r.semestre as semester, 
        r.note_ds as ds, 
        r.note_exam as exam, 
        r.note_tp as tp, 
        r.moyenne_finale as final_grade, 
        r.valide as passed, 
        r.annee_universitaire as year,
        m.nom as subjectName,
        m.code as subjectCode,
        m.coefficient as coef,
        m.credits_ects as credits
      FROM resultats r
      JOIN matieres m ON r.matiere_id = m.id
      WHERE r.student_id = ?
      ORDER BY r.semestre ASC, m.nom ASC
    `, [req.user.studentId]);
    res.json(results);
  } catch (error) {
    console.error('Results Fetch Error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
