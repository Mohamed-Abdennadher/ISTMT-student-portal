import express from 'express';
import pool from '../config/db.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// GET /api/library
router.get('/', authenticateToken, async (req, res) => {
  const { search, type } = req.query;

  try {
    let query = 'SELECT id, reference_code, titre, auteur, type, annee, disponibilite FROM bibliotheque WHERE 1=1';
    const queryParams = [];

    if (search) {
      query += ' AND (titre LIKE ? OR auteur LIKE ?)';
      queryParams.push(`%${search}%`, `%${search}%`);
    }

    if (type) {
      query += ' AND type = ?';
      queryParams.push(type);
    }

    const [library] = await pool.query(query, queryParams);
    
    res.json(library);
  } catch (error) {
    console.error('Library Fetch Error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// ─── ADMIN ENDPOINTS ─────────────────────────────────────────────────────────

// POST /api/bibliotheque
router.post('/', authenticateToken, async (req, res) => {
  const { titre, auteur, type, annee, specialiteId } = req.body;

  if (!titre || !auteur || !type || !annee) {
    return res.status(400).json({ error: 'Titre, auteur, type et année sont requis.' });
  }

  try {
    const { v4: uuidv4 } = await import('uuid');
    const id = uuidv4();
    const reference = `LIB-${new Date().getFullYear()}-${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}`;

    await pool.query(
      `INSERT INTO bibliotheque (id, reference_code, titre, auteur, type, annee, disponibilite, specialite_id)
       VALUES (?, ?, ?, ?, ?, ?, 'disponible', ?)`,
      [id, reference, titre, auteur, type, annee, specialiteId || null]
    );

    res.status(201).json({
      id,
      reference_code: reference,
      titre,
      auteur,
      type,
      annee,
      disponibilite: 'disponible',
      specialite: specialiteId || null,
    });
  } catch (error) {
    console.error('Library Create Error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
