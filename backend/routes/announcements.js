import express from 'express';
import pool from '../config/db.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// GET /api/announcements
router.get('/', authenticateToken, async (req, res) => {
  try {
    const [announcements] = await pool.query(`
      SELECT 
        id, 
        categorie, 
        titre, 
        contenu, 
        urgent, 
        published_at
      FROM ANNONCES
      WHERE expires_at IS NULL OR expires_at > NOW()
      ORDER BY urgent DESC, published_at DESC
    `);

    const formatted = announcements.map(a => ({
      id: a.id,
      categorie: a.categorie,
      titre: a.titre,
      contenu: a.contenu,
      urgent: a.urgent === 1 || a.urgent === true,
      published_at: a.published_at
    }));

    res.json(formatted);
  } catch (error) {
    console.error('Announcements Fetch Error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
