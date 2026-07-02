import express from 'express';
import pool from '../config/db.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// GET /api/students/me
router.get('/me', authenticateToken, async (req, res) => {
  if (!req.user.studentId) {
    return res.status(403).json({ error: 'User is not a student' });
  }

  try {
    const [students] = await pool.query(`
      SELECT s.id, s.nom, s.prenom, s.cin, s.email, s.niveau_etudes,
             g.nom as groupe_nom, g.id as groupe_id,
             sp.nom as specialite_nom, sp.id as specialite_id
      FROM students s
      LEFT JOIN student_groupe sg ON s.id = sg.student_id
      LEFT JOIN groupes g ON sg.groupe_id = g.id
      LEFT JOIN specialites sp ON g.specialite_id = sp.id
      WHERE s.id = ?
      ORDER BY sg.assigned_at DESC LIMIT 1
    `, [req.user.studentId]);

    if (students.length === 0) {
      return res.status(404).json({ error: 'Student not found' });
    }

    const student = students[0];

    let registrationStatus = 'not_started';
    const [inscriptions] = await pool.query(
      'SELECT statut FROM inscriptions WHERE student_id = ? ORDER BY submitted_at DESC LIMIT 1', 
      [req.user.studentId]
    );
    if (inscriptions.length > 0) {
      registrationStatus = inscriptions[0].statut;
    }

    res.json({
      user: {
        id: req.user.id,
        matricule: req.user.matricule,
        role: req.user.role,
        student_id: req.user.studentId
      },
      student: {
        id: student.id,
        nom: student.nom,
        prenom: student.prenom,
        cin: student.cin,
        email: student.email,
        niveau_etudes: student.niveau_etudes || 'L1',
        specialite: student.specialite_id ? {
          id: student.specialite_id,
          nom: student.specialite_nom
        } : null,
        groupe: student.groupe_id ? {
          id: student.groupe_id,
          nom: student.groupe_nom
        } : null
      },
      registrationStatus
    });
  } catch (error) {
    console.error('Students Me Error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/students/me/card
router.get('/me/card', authenticateToken, async (req, res) => {
  if (!req.user.studentId) {
    return res.status(403).json({ error: 'User is not a student' });
  }

  try {
    const [cartes] = await pool.query(`
      SELECT id, qr_code_data, barcode, annee_universitaire, active, date_expiration
      FROM cartes_etudiantes 
      WHERE student_id = ? AND active = 1
      ORDER BY date_emission DESC LIMIT 1
    `, [req.user.studentId]);

    if (cartes.length === 0) {
       return res.status(404).json({ error: 'Student card not found' });
    }

    const carte = cartes[0];
    
    // Formatting the date object to match "YYYY-MM-DD"
    const expirationDate = carte.date_expiration ? new Date(carte.date_expiration).toISOString().split('T')[0] : null;

    res.json({
      id: carte.id,
      qr_code_data: carte.qr_code_data,
      barcode: carte.barcode,
      annee_universitaire: carte.annee_universitaire,
      active: carte.active === 1 || carte.active === true,
      date_expiration: expirationDate
    });
  } catch (error) {
    console.error('Student Card Error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ─── ADMIN ENDPOINTS ─────────────────────────────────────────────────────────

// GET /api/students
router.get('/', authenticateToken, async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT 
        s.id, 
        s.nom, 
        s.prenom, 
        s.cin, 
        s.email, 
        s.niveau_etudes,
        sp.nom AS specialite_nom,
        g.nom AS groupe_nom
      FROM students s
      LEFT JOIN student_groupe sg ON s.id = sg.student_id
      LEFT JOIN groupes g ON sg.groupe_id = g.id
      LEFT JOIN specialites sp ON g.specialite_id = sp.id
      ORDER BY s.nom, s.prenom
    `);

    const formatted = rows.map(r => ({
      id: r.id,
      nom: r.nom,
      prenom: r.prenom,
      cin: r.cin,
      email: r.email,
      niveau: r.niveau_etudes || 'L1',
      specialite: r.specialite_nom || 'Non assigné',
      groupe: r.groupe_nom || 'Non assigné',
    }));

    res.json(formatted);
  } catch (error) {
    console.error('Students Admin Fetch Error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
