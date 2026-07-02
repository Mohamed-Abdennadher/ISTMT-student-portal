import express from 'express';
import pool from '../config/db.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// GET /api/results/me
router.get('/me', authenticateToken, async (req, res) => {
  if (!req.user.studentId) return res.status(403).json({ error: 'Not a student' });

  const semestre = req.query.semestre ? parseInt(req.query.semestre, 10) : null;

  try {
    let query = `
      SELECT 
        r.id, 
        r.semestre, 
        r.note_ds, 
        r.note_exam, 
        r.note_tp, 
        r.moyenne_finale, 
        r.valide, 
        r.annee_universitaire,
        m.nom as matiere_nom,
        m.coefficient,
        m.credits_ects
      FROM resultats r
      JOIN matieres m ON r.matiere_id = m.id
      WHERE r.student_id = ?
    `;
    const queryParams = [req.user.studentId];

    if (semestre) {
      query += ` AND r.semestre = ?`;
      queryParams.push(semestre);
    }
    
    query += ` ORDER BY r.semestre ASC, m.nom ASC`;

    const [results] = await pool.query(query, queryParams);

    if (results.length === 0) {
       return res.json({
         semestre: semestre || 1,
         annee_universitaire: "2023-2024",
         grades: []
       });
    }

    const responseData = {
      semestre: semestre || results[0].semestre,
      annee_universitaire: results[0].annee_universitaire,
      grades: results.map(r => ({
        id: r.id,
        note_ds: r.note_ds,
        note_tp: r.note_tp,
        note_exam: r.note_exam,
        moyenne_finale: r.moyenne_finale,
        valide: r.valide === 1 || r.valide === true,
        matiere: {
          nom: r.matiere_nom,
          coefficient: r.coefficient,
          credits_ects: r.credits_ects
        }
      }))
    };

    res.json(responseData);
  } catch (error) {
    console.error('Results Fetch Error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
