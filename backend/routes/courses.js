import express from 'express';
import pool from '../config/db.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

const getStudentGroupId = async (studentId) => {
  const [rows] = await pool.query(
    'SELECT groupe_id FROM STUDENT_GROUPE WHERE student_id = ? ORDER BY assigned_at DESC LIMIT 1',
    [studentId]
  );
  return rows.length > 0 ? rows[0].groupe_id : null;
};

// GET /api/courses/me
router.get('/me', authenticateToken, async (req, res) => {
  if (!req.user.studentId) return res.status(403).json({ error: 'Not a student' });

  try {
    const groupeId = await getStudentGroupId(req.user.studentId);
    if (!groupeId) return res.json([]);
    
    const [groups] = await pool.query('SELECT specialite_id FROM GROUPES WHERE id = ?', [groupeId]);
    if (groups.length === 0) return res.json([]);
    const specialiteId = groups[0].specialite_id;

    // Fetch courses/matieres for this specialite
    const [matieres] = await pool.query(`
      SELECT 
        m.id, 
        m.nom,
        m.type,
        m.coefficient
      FROM MATIERES m
      WHERE m.specialite_id = ?
    `, [specialiteId]);

    // Fetch all resources for these matieres
    const [ressources] = await pool.query(`
      SELECT 
        c.id, 
        c.matiere_id,
        c.titre, 
        c.type_ressource, 
        c.file_url, 
        c.taille_mo
      FROM COURS_RESSOURCES c
      JOIN MATIERES m ON c.matiere_id = m.id
      WHERE m.specialite_id = ?
    `, [specialiteId]);

    const formattedCourses = matieres.map(m => {
      const courseRessources = ressources.filter(r => r.matiere_id === m.id).map(r => ({
        id: r.id,
        titre: r.titre,
        type_ressource: r.type_ressource,
        file_url: r.file_url,
        taille_mo: r.taille_mo
      }));

      return {
        id: m.id,
        nom: m.nom,
        type: m.type || "Fondamentale",
        coefficient: m.coefficient,
        ressources: courseRessources
      };
    });

    res.json(formattedCourses);
  } catch (error) {
    console.error('Courses Fetch Error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
