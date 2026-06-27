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
    const dir = path.join(__dirname, '../uploads/reclamations/');
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'rec-' + req.user.matricule + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});
const upload = multer({ storage });

const generateReference = async () => {
  const year = new Date().getFullYear();
  const [rows] = await pool.query(
    `SELECT COUNT(*) as count FROM RECLAMATIONS WHERE YEAR(submitted_at) = ?`,
    [year]
  );
  const num = (rows[0].count || 0) + 1;
  return `REC-${year}-${String(num).padStart(3, '0')}`;
};

// GET /api/reclamations/me
router.get('/me', authenticateToken, async (req, res) => {
  if (!req.user.studentId) return res.status(403).json({ error: 'Only students can view reclamations.' });

  try {
    const [reclamations] = await pool.query(`
      SELECT 
        id,
        reference_code,
        type_reclamation,
        titre,
        statut,
        submitted_at
      FROM RECLAMATIONS
      WHERE student_id = ?
      ORDER BY submitted_at DESC
    `, [req.user.studentId]);

    const formatted = reclamations.map(r => ({
      id: r.id,
      reference_code: r.reference_code,
      type_reclamation: r.type_reclamation,
      titre: r.titre,
      statut: r.statut,
      submitted_at: r.submitted_at
    }));

    res.json(formatted);
  } catch (error) {
    console.error('Reclamation Fetch Error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/reclamations
router.post('/', authenticateToken, upload.single('attachment'), async (req, res) => {
  if (!req.user.studentId) return res.status(403).json({ error: 'Only students can submit reclamations.' });

  const category = req.body.type_reclamation || req.body.category || 'AUTRE';
  const subject = req.body.titre || req.body.subject;
  const description = req.body.description;

  if (!subject || !description) {
    return res.status(400).json({ error: 'Subject and description are required.' });
  }

  try {
    const id = uuidv4();
    const reference = await generateReference();
    const attachmentUrl = req.file ? `/uploads/reclamations/${req.file.filename}` : null;
    const attachmentName = req.file ? req.file.originalname : null;

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      await connection.query(
        `INSERT INTO RECLAMATIONS (id, student_id, reference_code, type_reclamation, titre, description, statut, submitted_at) 
         VALUES (?, ?, ?, ?, ?, ?, 'en_attente', NOW())`,
        [id, req.user.studentId, reference, category, subject, description]
      );

      if (attachmentUrl) {
        const docId = uuidv4();
        await connection.query(
          `INSERT INTO RECLAMATION_DOCUMENTS (id, reclamation_id, file_url, file_name, uploaded_at) 
           VALUES (?, ?, ?, ?, NOW())`,
          [docId, id, attachmentUrl, attachmentName]
        );
      }

      await connection.commit();
      
      res.status(201).json({
        id,
        reference_code: reference,
        statut: "en_attente"
      });
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('Reclamation Submit Error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ─── ADMIN ENDPOINTS ─────────────────────────────────────────────────────────

// GET /api/reclamations (all — for admin panel)
router.get('/', authenticateToken, async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT 
        r.id,
        r.reference_code,
        r.titre,
        r.description,
        r.statut,
        r.type_reclamation,
        r.submitted_at,
        s.nom,
        s.prenom
      FROM RECLAMATIONS r
      JOIN STUDENTS s ON r.student_id = s.id
      ORDER BY r.submitted_at DESC
    `);

    const formatted = rows.map(r => ({
      id: r.id,
      referenceCode: r.reference_code,
      titre: r.titre,
      description: r.description,
      statut: r.statut,
      typeReclamation: r.type_reclamation,
      submittedAt: r.submitted_at,
      student: {
        nom: r.nom,
        prenom: r.prenom,
      },
    }));

    res.json(formatted);
  } catch (error) {
    console.error('Reclamations Admin Fetch Error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/reclamations/:id/status
router.post('/:id/status', authenticateToken, async (req, res) => {
  const { id } = req.params;
  const { statut } = req.body;

  if (!statut) {
    return res.status(400).json({ error: 'Le statut est requis.' });
  }

  try {
    const [result] = await pool.query(
      'UPDATE RECLAMATIONS SET statut = ? WHERE id = ?',
      [statut, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Réclamation non trouvée.' });
    }

    res.json({ success: true });
  } catch (error) {
    console.error('Reclamation Status Update Error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
