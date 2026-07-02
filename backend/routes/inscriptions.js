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

// POST /api/inscriptions
router.post('/', authenticateToken, async (req, res) => {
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

    const [inscriptions] = await pool.query('SELECT id, submitted_at FROM INSCRIPTIONS WHERE student_id = ? ORDER BY submitted_at DESC LIMIT 1', [req.user.studentId]);
    
    let inscriptionId;
    let submittedAt;

    // Fetch specialite_id from student's group
    const [specialiteRows] = await pool.query(`
      SELECT g.specialite_id 
      FROM STUDENT_GROUPE sg 
      JOIN GROUPES g ON sg.groupe_id = g.id 
      WHERE sg.student_id = ? 
      ORDER BY sg.assigned_at DESC LIMIT 1
    `, [req.user.studentId]);
    
    const specialiteId = specialiteRows.length > 0 ? specialiteRows[0].specialite_id : null;

    if (inscriptions.length > 0) {
      inscriptionId = inscriptions[0].id;
      await pool.query('UPDATE INSCRIPTIONS SET statut = "en_attente", submitted_at = NOW(), specialite_id = ? WHERE id = ?', [specialiteId, inscriptionId]);
      submittedAt = new Date(); // roughly NOW
    } else {
      // Create new inscription
      inscriptionId = uuidv4();
      submittedAt = new Date();
      await pool.query(
        'INSERT INTO INSCRIPTIONS (id, student_id, specialite_id, statut, annee_universitaire, submitted_at) VALUES (?, ?, ?, "en_attente", ?, NOW())', 
        [inscriptionId, req.user.studentId, specialiteId, '2023-2024']
      ); 
    }

    res.status(201).json({ 
      message: 'Inscription soumise avec succès', 
      inscription: {
        id: inscriptionId,
        statut: "En attente",
        submitted_at: submittedAt
      } 
    });
  } catch (error) {
    console.error('Registration Submit Error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/inscriptions/documents
// Keeping this endpoint to support the current frontend's upload-then-submit flow
router.post('/documents', authenticateToken, upload.single('file'), async (req, res) => {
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
      // Fetch specialite_id from student's group
      const [specialiteRows] = await pool.query(`
        SELECT g.specialite_id 
        FROM STUDENT_GROUPE sg 
        JOIN GROUPES g ON sg.groupe_id = g.id 
        WHERE sg.student_id = ? 
        ORDER BY sg.assigned_at DESC LIMIT 1
      `, [req.user.studentId]);
      const specialiteId = specialiteRows.length > 0 ? specialiteRows[0].specialite_id : null;

      inscriptionId = uuidv4();
      await pool.query(
        'INSERT INTO INSCRIPTIONS (id, student_id, specialite_id, statut, annee_universitaire, submitted_at) VALUES (?, ?, ?, "en_attente", ?, NOW())', 
        [inscriptionId, req.user.studentId, specialiteId, '2023-2024']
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
        'INSERT INTO DOCUMENTS_INSCRIPTION (id, inscription_id, document_type, file_url, statut, uploaded_at) VALUES (?, ?, ?, ?, "soumis", NOW())', 
        [docId, inscriptionId, documentId, fileUrl]
      );
    }

    res.status(201).json({ status: 'success', fileUrl, documentId });
  } catch (error) {
    console.error('Upload Error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/inscriptions/me
router.get('/me', authenticateToken, async (req, res) => {
  if (!req.user.studentId) {
    return res.status(403).json({ error: 'Only students have a registration status.' });
  }

  try {
    const [inscriptions] = await pool.query(
      'SELECT id, statut, admin_feedback, annee_universitaire, reviewed_at FROM INSCRIPTIONS WHERE student_id = ? ORDER BY submitted_at DESC LIMIT 1', 
      [req.user.studentId]
    );
    
    if (inscriptions.length === 0) {
      return res.json({ id: null, statut: 'not_started', admin_feedback: '', documents: [], annee_universitaire: '', reviewed_at: null });
    }

    const inscription = inscriptions[0];
    const [documents] = await pool.query(
      'SELECT id, document_type, file_url, statut FROM DOCUMENTS_INSCRIPTION WHERE inscription_id = ?', 
      [inscription.id]
    );

    res.json({
      id: inscription.id,
      statut: inscription.statut,
      admin_feedback: inscription.admin_feedback || '',
      annee_universitaire: inscription.annee_universitaire || '',
      reviewed_at: inscription.reviewed_at || null,
      documents: documents.map(d => ({
        id: d.id,
        document_type: d.document_type,
        statut: d.statut,
        file_url: d.file_url
      }))
    });
  } catch (error) {
    console.error('Status Error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ─── ADMIN ENDPOINTS ─────────────────────────────────────────────────────────

// GET /api/inscriptions/pending
router.get('/pending', authenticateToken, async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT 
        i.id,
        i.statut,
        i.submitted_at,
        s.nom,
        s.prenom,
        s.cin,
        s.email,
        s.date_naissance
      FROM INSCRIPTIONS i
      JOIN STUDENTS s ON i.student_id = s.id
      WHERE i.statut = 'en_attente'
      ORDER BY i.submitted_at DESC
    `);

    const formatted = rows.map(r => ({
      id: r.id,
      statut: r.statut,
      submittedAt: r.submitted_at,
      student: {
        nom: r.nom,
        prenom: r.prenom,
        cin: r.cin,
        email: r.email,
        dateNaissance: r.date_naissance,
      },
    }));

    res.json(formatted);
  } catch (error) {
    console.error('Pending Inscriptions Error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/inscriptions/:id/status
router.post('/:id/status', authenticateToken, async (req, res) => {
  const { id } = req.params;
  const { statut } = req.body;

  if (!statut) {
    return res.status(400).json({ error: 'Le statut est requis.' });
  }

  try {
    const [result] = await pool.query(
      'UPDATE INSCRIPTIONS SET statut = ?, updated_at = NOW() WHERE id = ?',
      [statut, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Inscription non trouvée.' });
    }

    res.json({ success: true });
  } catch (error) {
    console.error('Update Inscription Status Error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
