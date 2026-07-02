import express from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import pool from '../config/db.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  try {
    // 1. Check if it's an admin logging in
    const [admins] = await pool.query('SELECT * FROM USERS WHERE matricule = ? AND role = "admin"', [email]);
    
    if (admins.length > 0) {
      const admin = admins[0];
      const validAdminPassword = await bcrypt.compare(password, admin.password_hash);
      
      if (validAdminPassword) {
        const token = jwt.sign(
          { id: admin.id, role: 'admin', matricule: admin.matricule },
          process.env.JWT_SECRET,
          { expiresIn: '24h' }
        );
        return res.json({ token, user: { id: admin.id, role: 'admin' } });
      }
    }

    // 2. Since email is in the STUDENTS table and password_hash is in USERS table, we JOIN them.
    const [users] = await pool.query(`
      SELECT u.id as user_id, u.matricule, u.password_hash, u.role, 
             s.id as student_id, s.nom, s.prenom, s.email, s.cin, s.niveau_etudes,
             g.nom as groupe_nom, g.id as groupe_id,
             sp.nom as specialite_nom, sp.id as specialite_id
      FROM USERS u
      JOIN STUDENTS s ON u.id = s.user_id
      LEFT JOIN STUDENT_GROUPE sg ON s.id = sg.student_id
      LEFT JOIN GROUPES g ON sg.groupe_id = g.id
      LEFT JOIN SPECIALITES sp ON g.specialite_id = sp.id
      WHERE s.email = ?
      ORDER BY sg.assigned_at DESC LIMIT 1
    `, [email]);

    if (users.length === 0) {
      return res.status(401).json({ error: 'Email ou mot de passe incorrect.' });
    }

    const user = users[0];
    const validPassword = await bcrypt.compare(password, user.password_hash);

    if (!validPassword) {
      return res.status(401).json({ error: 'Email ou mot de passe incorrect.' });
    }

    let registrationStatus = 'not_started';

    // Fetch inscriptions status
    const [inscriptions] = await pool.query(
      'SELECT statut FROM INSCRIPTIONS WHERE student_id = ? ORDER BY submitted_at DESC LIMIT 1', 
      [user.student_id]
    );
    
    if (inscriptions.length > 0) {
      registrationStatus = inscriptions[0].statut;
    }

    const token = jwt.sign(
      { id: user.user_id, matricule: user.matricule, role: user.role, studentId: user.student_id },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      token,
      user: {
        id: user.user_id,
        matricule: user.matricule,
        role: user.role,
        student_id: user.student_id
      },
      student: {
        id: user.student_id,
        nom: user.nom,
        prenom: user.prenom,
        cin: user.cin,
        email: user.email,
        niveau_etudes: user.niveau_etudes || 'L1',
        specialite: user.specialite_id ? { id: user.specialite_id, nom: user.specialite_nom } : null,
        groupe: user.groupe_id ? { id: user.groupe_id, nom: user.groupe_nom } : null
      },
      registrationStatus
    });

  } catch (error) {
    console.error('Login Error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});



export default router;
