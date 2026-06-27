import express from 'express';
import pool from '../config/db.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Helper to get student's active group
const getStudentGroupId = async (studentId) => {
  const [rows] = await pool.query(
    'SELECT groupe_id FROM STUDENT_GROUPE WHERE student_id = ? ORDER BY assigned_at DESC LIMIT 1',
    [studentId]
  );
  return rows.length > 0 ? rows[0].groupe_id : null;
};

// GET /api/schedules/me
router.get('/me', authenticateToken, async (req, res) => {
  if (!req.user.studentId) return res.status(403).json({ error: 'Not a student' });

  try {
    const groupeId = await getStudentGroupId(req.user.studentId);
    if (!groupeId) return res.json([]); 
    
    const [schedule] = await pool.query(`
      SELECT 
        e.id, 
        e.jour_semaine, 
        e.heure_debut, 
        e.heure_fin, 
        e.nom_professeur, 
        e.salle, 
        e.type_seance,
        m.nom as matiere_nom,
        m.code as matiere_code
      FROM EMPLOI_DU_TEMPS e
      JOIN MATIERES m ON e.matiere_id = m.id
      WHERE e.groupe_id = ?
    `, [groupeId]);

    const formattedSchedule = schedule.map(s => ({
      id: s.id,
      jour_semaine: s.jour_semaine,
      heure_debut: s.heure_debut ? s.heure_debut.substring(0, 8) : '', // HH:mm:ss format as spec
      heure_fin: s.heure_fin ? s.heure_fin.substring(0, 8) : '',
      salle: s.salle,
      type_seance: s.type_seance,
      nom_professeur: s.nom_professeur,
      matiere: {
        nom: s.matiere_nom,
        code: s.matiere_code
      }
    }));

    res.json(formattedSchedule);
  } catch (error) {
    console.error('Schedule Fetch Error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
