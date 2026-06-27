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

// Multer config
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(__dirname, '../uploads/documents/');
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, req.user.matricule + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});
const upload = multer({ storage });

// POST /api/registration/submit
router.post('/submit', authenticateToken, async (req, res) => {
  if (!req.user.studentId) {
    return res.status(403).json({ error: 'Only students can submit a registration.' });
  }

  const { studentInfo } = req.body;
  try {
    if (studentInfo) {
      await pool.query(
        'UPDATE STUDENTS SET nom = ?, prenom = ? WHERE id = ?',
        [studentInfo.lastName || '', studentInfo.firstName || '', req.user.studentId]
      );
    }

    const [inscriptions] = await pool.query('SELECT id FROM INSCRIPTIONS WHERE student_id = ? ORDER BY submitted_at DESC LIMIT 1', [req.user.studentId]);
    
    if (inscriptions.length > 0) {
      await pool.query('UPDATE INSCRIPTIONS SET statut = "en_attente", submitted_at = NOW() WHERE id = ?', [inscriptions[0].id]);
    } else {
      // Create new inscription
      const newId = uuidv4();
      await pool.query(
        'INSERT INTO INSCRIPTIONS (id, student_id, statut, annee_universitaire, submitted_at) VALUES (?, ?, "en_attente", ?, NOW())', 
        [newId, req.user.studentId, '2025/2026']
      );
    }

    res.json({ status: 'success', registrationStatus: 'en_attente' });
  } catch (error) {
    console.error('Registration Submit Error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/registration/upload-document
router.post('/upload-document', authenticateToken, upload.single('file'), async (req, res) => {
  if (!req.user.studentId) {
    return res.status(403).json({ error: 'Only students can upload documents.' });
  }

  const { documentId } = req.body; // 'recu_paiement', 'cin', etc.
  
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }

  const fileUrl = `/uploads/documents/${req.file.filename}`;

  try {
    let [inscriptions] = await pool.query('SELECT id FROM INSCRIPTIONS WHERE student_id = ? ORDER BY submitted_at DESC LIMIT 1', [req.user.studentId]);
    let inscriptionId;
    
    if (inscriptions.length === 0) {
      inscriptionId = uuidv4();
      await pool.query(
        'INSERT INTO INSCRIPTIONS (id, student_id, statut, annee_universitaire, submitted_at) VALUES (?, ?, "en_attente", ?, NOW())', 
        [inscriptionId, req.user.studentId, '2025/2026']
      );
    } else {
      inscriptionId = inscriptions[0].id;
    }

    const [docs] = await pool.query('SELECT id FROM DOCUMENTS_INSCRIPTION WHERE inscription_id = ? AND document_type = ?', [inscriptionId, documentId]);
    
    if (docs.length > 0) {
      await pool.query('UPDATE DOCUMENTS_INSCRIPTION SET file_url = ?, uploaded_at = NOW() WHERE id = ?', [fileUrl, docs[0].id]);
    } else {
      const docId = uuidv4();
      await pool.query(
        'INSERT INTO DOCUMENTS_INSCRIPTION (id, inscription_id, document_type, file_url, statut, uploaded_at) VALUES (?, ?, ?, ?, "en_attente", NOW())', 
        [docId, inscriptionId, documentId, fileUrl]
      );
    }

    res.json({ status: 'success', fileUrl, documentId });
  } catch (error) {
    console.error('Upload Error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/registration/status
router.get('/status', authenticateToken, async (req, res) => {
  if (!req.user.studentId) {
    return res.status(403).json({ error: 'Only students have a registration status.' });
  }

  try {
    const [inscriptions] = await pool.query(
      'SELECT id, statut, admin_feedback FROM INSCRIPTIONS WHERE student_id = ? ORDER BY submitted_at DESC LIMIT 1', 
      [req.user.studentId]
    );
    
    if (inscriptions.length === 0) {
      return res.json({ registrationStatus: 'not_started', adminFeedback: '', documents: [] });
    }

    const inscription = inscriptions[0];
    const [documents] = await pool.query(
      'SELECT document_type as type, file_url as url, statut FROM DOCUMENTS_INSCRIPTION WHERE inscription_id = ?', 
      [inscription.id]
    );

    res.json({
      registrationStatus: inscription.statut,
      adminFeedback: inscription.admin_feedback || '',
      documents
    });
  } catch (error) {
    console.error('Status Error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
