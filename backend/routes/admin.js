import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import pool from '../config/db.js';
import { authenticateToken } from '../middleware/auth.js';
import bcrypt from 'bcrypt';

const router = express.Router();

// 1. Dashboard
router.get('/dashboard/metrics', authenticateToken, async (req, res) => {
  try {
    const [[{ pendingInscriptions }]] = await pool.query(
      `SELECT COUNT(*) AS pendingInscriptions FROM INSCRIPTIONS WHERE statut = 'en_attente'`
    );
    const [[{ pendingAbsences }]] = await pool.query(
      `SELECT COUNT(*) AS pendingAbsences FROM JUSTIFICATIFS WHERE statut = 'en_attente'`
    );
    const [[{ pendingReclamations }]] = await pool.query(
      `SELECT COUNT(*) AS pendingReclamations FROM RECLAMATIONS WHERE statut = 'en_attente'`
    );
    const [[{ totalStudents }]] = await pool.query(
      'SELECT COUNT(*) AS totalStudents FROM STUDENTS'
    );

    res.json({
      pendingInscriptions,
      pendingAbsences,
      pendingReclamations,
      totalStudents
    });
  } catch (error) {
    console.error('Dashboard Fetch Error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// 2. Inscriptions
router.get('/inscriptions/pending', authenticateToken, async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT 
        i.id,
        i.statut,
        s.nom,
        s.prenom,
        s.cin,
        s.email,
        s.date_naissance as dateNaissance,
        s.lieu_naissance as lieuNaissance,
        s.genre,
        s.telephone as tel,
        s.adresse,
        s.niveau_etudes as niveau
      FROM INSCRIPTIONS i
      JOIN STUDENTS s ON i.student_id = s.id
      WHERE i.statut = 'en_attente'
      ORDER BY i.submitted_at DESC
    `);
    
    const formatted = rows.map(r => ({
      id: r.id,
      statut: r.statut,
      student: {
        nom: r.nom,
        prenom: r.prenom,
        cin: r.cin,
        email: r.email,
        dateNaissance: r.dateNaissance,
        lieuNaissance: r.lieuNaissance,
        genre: r.genre,
        tel: r.tel,
        adresse: r.adresse,
        niveau: r.niveau
      }
    }));
    res.json(formatted);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.get('/inscriptions/:id/documents', authenticateToken, async (req, res) => {
  try {
    const [docs] = await pool.query(
      'SELECT id, document_type as type, file_url as fileUrl FROM DOCUMENTS_INSCRIPTION WHERE inscription_id = ?',
      [req.params.id]
    );
    res.json(docs);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.post('/inscriptions/:id/approve', authenticateToken, async (req, res) => {
  try {
    await pool.query('UPDATE INSCRIPTIONS SET statut = "approuve", reviewed_at = NOW() WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: "Inscription approuvé avec succès." });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.post('/inscriptions/:id/reject', authenticateToken, async (req, res) => {
  try {
    await pool.query(' INSERT INTO INSCRIPTIONS (id, statut, admin_feedback, updated_at) VALUES (?,"rejete", ?, NOW())', [req.body.reason || '', req.params.id]);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// 3. Réclamations
router.get('/reclamations', authenticateToken, async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT 
        r.id,
        r.reference_code as referenceCode,
        r.titre,
        r.description,
        r.type_reclamation as typeReclamation,
        r.statut,
        r.submitted_at as submittedAt,
        s.nom,
        s.prenom,
        s.cin,
        s.niveau_etudes as niveauEtudes
      FROM RECLAMATIONS r
      JOIN STUDENTS s ON r.student_id = s.id
      ORDER BY r.submitted_at DESC
    `);
    
    const formatted = rows.map(r => ({
      id: r.id,
      referenceCode: r.referenceCode,
      titre: r.titre,
      description: r.description,
      typeReclamation: r.typeReclamation,
      statut: r.statut,
      submittedAt: r.submittedAt,
      student: { nom: r.nom, prenom: r.prenom, cin: r.cin, niveauEtudes: r.niveauEtudes }
    }));
    res.json(formatted);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.post('/reclamations/:id/status', authenticateToken, async (req, res) => {
  try {
    await pool.query('UPDATE RECLAMATIONS SET statut = ? WHERE id = ?', [req.body.statut, req.params.id]);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// 4. Absences
router.get('/absences', authenticateToken, async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT 
        a.id,
        a.date_absence as date,
        a.justifie,
        a.statut_justif,
        m.nom as matiere,
        e.type_seance,
        s.nom,
        s.prenom,
        s.cin,
        g.nom as groupe,
        j.id as justif_id,
        j.file_url as fileUrl,
        j.statut as justif_status,
        j.motif as justif_motif,
        j.submitted_at as submittedAt
      FROM ABSENCES a
      JOIN STUDENTS s ON a.student_id = s.id
      JOIN EMPLOI_DU_TEMPS e ON a.emploi_id = e.id
      JOIN MATIERES m ON e.matiere_id = m.id
      LEFT JOIN STUDENT_GROUPE sg ON sg.student_id = s.id
      LEFT JOIN GROUPES g ON sg.groupe_id = g.id
      LEFT JOIN JUSTIFICATIFS j ON j.absence_id = a.id
      ORDER BY a.date_absence DESC
    `);

    const formatted = rows.map(r => ({
      id: r.id,
      date: r.date ? r.date.toISOString().split('T')[0] : '',
      matiere: r.matiere,
      typeSeance: r.type_seance,
      justifie: r.justifie === 1 || r.justifie === true,
      statutJustif: r.statut_justif,
      student: { nom: r.nom, prenom: r.prenom, cin: r.cin, groupe: r.groupe },
      justificatif: r.justif_id ? {
        id: r.justif_id,
        fileUrl: r.fileUrl,
        status: r.justif_status,
        motif: r.justif_motif,
        submittedAt: r.submittedAt
      } : null
    }));
    res.json(formatted);
  } catch (error) {
    console.error('Admin absences error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

router.post('/absences/:id/justificatif/:justificatifId/status', authenticateToken, async (req, res) => {
  const { id, justificatifId } = req.params;
  const { statutAbsence, statutJustif } = req.body;
  
  if (!statutAbsence || !statutJustif) {
    return res.status(400).json({ error: 'statutAbsence and statutJustif are required.' });
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await connection.query('UPDATE JUSTIFICATIFS SET statut = ?, reviewed_at = NOW() WHERE id = ?', [statutJustif, justificatifId]);
    
    const isJustified = (statutAbsence === 'Validé' || statutAbsence === 'accepte' || statutJustif === 'Approuvé') ? 1 : 0;
    
    await connection.query('UPDATE ABSENCES SET justifie = ?, statut_justif = ? WHERE id = ?', [isJustified, statutAbsence, id]);
    
    await connection.commit();
    res.json({ success: true });
  } catch (error) {
    await connection.rollback();
    console.error('Absence Justificatif Status Update Error:', error);
    res.status(500).json({ error: 'Server error' });
  } finally {
    connection.release();
  }
});

// 5. Bibliothèque
router.get('/bibliotheque', authenticateToken, async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT id, titre, auteur, type, reference_code as referenceCode, annee, disponibilite FROM BIBLIOTHEQUE');
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.post('/bibliotheque', authenticateToken, async (req, res) => {
  const { titre, auteur, type, referenceCode, annee, disponibilite, description } = req.body;
  try {
    const id = uuidv4();
    await pool.query(
      'INSERT INTO BIBLIOTHEQUE (id, titre, auteur, type, reference_code, annee, disponibilite) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [id, titre, auteur, type, referenceCode, annee, disponibilite]
    );
    res.json({ id, titre, auteur, type, referenceCode, annee, disponibilite });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.delete('/bibliotheque/:id', authenticateToken, async (req, res) => {
  try {
    await pool.query('DELETE FROM BIBLIOTHEQUE WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// 6. Annonces
router.get('/annonces', authenticateToken, async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT id, titre, contenu, categorie, urgent, published_at as publishedAt FROM ANNONCES ORDER BY published_at DESC');
    const formatted = rows.map(r => ({ ...r, urgent: r.urgent === 1 || r.urgent === true }));
    res.json(formatted);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.post('/annonces', authenticateToken, async (req, res) => {
  const { titre, contenu, categorie, urgent } = req.body;
  try {
    const id = uuidv4();
    await pool.query(
      'INSERT INTO ANNONCES (id, titre, contenu, categorie, urgent, published_at) VALUES (?, ?, ?, ?, ?, NOW())',
      [id, titre, contenu, categorie, urgent ? 1 : 0]
    );
    res.json({ id, titre, contenu, categorie, urgent: !!urgent });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

router.delete('/annonces/:id', authenticateToken, async (req, res) => {
  try {
    await pool.query('DELETE FROM ANNONCES WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// 7. Catalogue
// 7.1 Students
router.get('/students', authenticateToken, async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT st.id, st.nom, st.prenom, st.cin, st.email, st.niveau_etudes as niveau,
             g.nom as groupe,
             sp.nom as specialite,
             i.statut as inscription_status,
             i.annee_universitaire as annee
      FROM STUDENTS st
      LEFT JOIN STUDENT_GROUPE sg ON st.id = sg.student_id
      LEFT JOIN GROUPES g ON sg.groupe_id = g.id
      LEFT JOIN SPECIALITES sp ON g.specialite_id = sp.id
      LEFT JOIN INSCRIPTIONS i ON st.id = i.student_id
      ORDER BY st.nom ASC
    `);
    res.json(rows);
  } catch (error) { res.status(500).json({ error: 'Server error' }); }
});

router.post('/students', authenticateToken, async (req, res) => {
  const { nom, prenom, cin, email, dateNaissance, tel, niveau, specialiteId, groupeId, password } = req.body;
  
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const userId = uuidv4();
    const studentId = uuidv4();
    
    // Hash is now provided by the frontend
    const hashedPassword = password;
    
    // Insert into USERS table
    await connection.query(
      'INSERT INTO USERS (id, matricule, password_hash, role) VALUES (?, ?, ?, ?)',
      [userId, cin, hashedPassword, 'student']
    );

    // Insert into STUDENTS table
    // Including specialite_id if it exists in the schema, otherwise we will add it to STUDENT_SPECIALITE table
    await connection.query(
      'INSERT INTO STUDENTS (id, user_id, nom, prenom, cin, email, date_naissance, telephone, niveau_etudes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [studentId, userId, nom, prenom, cin, email, dateNaissance, tel, niveau]
    );

    // Add student to specialite
    if (specialiteId) {
      try {
        await connection.query('INSERT INTO STUDENT_SPECIALITE (student_id, specialite_id, assigned_at) VALUES (?, ?, NOW())', [studentId, specialiteId]);
      } catch (err) {
        // If table doesn't exist, try updating the STUDENTS table directly
        await connection.query('UPDATE STUDENTS SET specialite_id = ? WHERE id = ?', [specialiteId, studentId]).catch(() => {});
      }
    }

    // You would add them to a group if specialiteId and groupeId are provided
    if (groupeId) {
      await connection.query('INSERT INTO STUDENT_GROUPE (student_id, groupe_id, assigned_at) VALUES (?, ?, NOW())', [studentId, groupeId]);
    }
    
    await connection.commit();
    res.json({ success: true, id: studentId });
  } catch (error) { 
    await connection.rollback();
    console.error(error);
    res.status(500).json({ error: 'Server error' }); 
  } finally {
    connection.release();
  }
});

router.delete('/students/:id', authenticateToken, async (req, res) => {
  try {
    await pool.query('DELETE FROM STUDENTS WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (error) { res.status(500).json({ error: 'Server error' }); }
});

// 7.2 Spécialités
router.get('/specialites', authenticateToken, async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT id, code, nom, description FROM SPECIALITES');
    res.json(rows);
  } catch (error) { res.status(500).json({ error: 'Server error' }); }
});


router.post('/specialites', authenticateToken, async (req, res) => {
  const { code, nom, description } = req.body;
  try {
    const id = uuidv4();
    await pool.query('INSERT INTO SPECIALITES (id, code, nom, description) VALUES (?, ?, ?, ?)', [id, code, nom, description]);
    res.json({ id, code, nom, description });
  } catch (error) { res.status(500).json({ error: 'Server error' }); }
});

router.delete('/specialites/:id', authenticateToken, async (req, res) => {
  try {
    await pool.query('DELETE FROM SPECIALITES WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (error) { res.status(500).json({ error: 'Server error' }); }
});

// 7.3 Groupes
router.get('/groupes', authenticateToken, async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT g.id, g.code, g.nom, g.capacite, g.specialite_id, s.nom as specialite
      FROM GROUPES g
      LEFT JOIN SPECIALITES s ON g.specialite_id = s.id
    `);
    res.json(rows);
  } catch (error) { res.status(500).json({ error: 'Server error' }); }
});

router.post('/groupes', authenticateToken, async (req, res) => {
  const { code, nom, capacite, specialiteId } = req.body;
  try {
    const id = uuidv4();
    await pool.query('INSERT INTO GROUPES (id, code, nom, capacite, specialite_id) VALUES (?, ?, ?, ?, ?)', [id, code, nom, capacite, specialiteId]);
    res.json({ id, code, nom, capacite, specialiteId });
  } catch (error) { res.status(500).json({ error: 'Server error' }); }
});

router.delete('/groupes/:id', authenticateToken, async (req, res) => {
  try {
    await pool.query('DELETE FROM GROUPES WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (error) { res.status(500).json({ error: 'Server error' }); }
});

// 7.4 Matières
router.get('/matieres', authenticateToken, async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT m.id, m.code, m.nom, m.coefficient, m.semestre, m.specialite_id, s.nom as specialite
      FROM MATIERES m
      LEFT JOIN SPECIALITES s ON m.specialite_id = s.id
    `);
    res.json(rows);
  } catch (error) { res.status(500).json({ error: 'Server error' }); }
});

router.post('/matieres', authenticateToken, async (req, res) => {
  const { code, nom, coefficient, semestre, specialiteId } = req.body;
  try {
    const id = uuidv4();
    await pool.query('INSERT INTO MATIERES (id, code, nom, coefficient, semestre, specialite_id) VALUES (?, ?, ?, ?, ?, ?)', [id, code, nom, coefficient, semestre, specialiteId]);
    res.json({ id, code, nom, coefficient, semestre, specialiteId });
  } catch (error) { res.status(500).json({ error: 'Server error' }); }
});

router.delete('/matieres/:id', authenticateToken, async (req, res) => {
  try {
    await pool.query('DELETE FROM MATIERES WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (error) { res.status(500).json({ error: 'Server error' }); }
});

// 7.5 Notes / Results
router.get('/notes', authenticateToken, async (req, res) => {
  const { groupeId, matiereId } = req.query;
  if (!groupeId || !matiereId) {
    return res.status(400).json({ error: 'groupeId and matiereId are required' });
  }

  try {
    const [rows] = await pool.query(`
      SELECT 
        s.id as student_id,
        s.nom,
        s.prenom,
        s.cin,
        r.id as result_id,
        r.note_ds,
        r.note_tp,
        r.note_exam,
        r.moyenne_finale
      FROM STUDENTS s
      JOIN STUDENT_GROUPE sg ON s.id = sg.student_id
      LEFT JOIN RESULTATS r ON s.id = r.student_id AND r.matiere_id = ?
      WHERE sg.groupe_id = ?
      ORDER BY s.nom ASC, s.prenom ASC
    `, [matiereId, groupeId]);

    const formatted = rows.map(r => ({
      id: r.student_id,
      nom: r.nom,
      prenom: r.prenom,
      cin: r.cin,
      result_id: r.result_id,
      noteDs: r.note_ds || 0,
      noteTp: r.note_tp || 0,
      noteExam: r.note_exam || 0
    }));

    res.json(formatted);
  } catch (error) {
    console.error('Notes Fetch Error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

router.post('/notes', authenticateToken, async (req, res) => {
  const { matiereId, notes } = req.body;

  if (!matiereId || !notes || !Array.isArray(notes)) {
    return res.status(400).json({ error: 'matiereId and notes array are required' });
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    for (const note of notes) {
      const { student_id, noteDs, noteTp, noteExam } = note;
      const ds = parseFloat(noteDs) || 0;
      const tp = parseFloat(noteTp) || 0;
      const exam = parseFloat(noteExam) || 0;
      
      const moyenne = (ds * 0.2) + (tp * 0.2) + (exam * 0.6);
      const valide = moyenne >= 10 ? 1 : 0;
      
      const [existing] = await connection.query(
        'SELECT id FROM RESULTATS WHERE student_id = ? AND matiere_id = ?',
        [student_id, matiereId]
      );

      if (existing.length > 0) {
        await connection.query(
          'UPDATE RESULTATS SET note_ds = ?, note_tp = ?, note_exam = ?, moyenne_finale = ?, valide = ? WHERE id = ?',
          [ds, tp, exam, moyenne, valide, existing[0].id]
        );
      } else {
        const resultId = uuidv4();
        const [matiere] = await connection.query('SELECT semestre FROM MATIERES WHERE id = ?', [matiereId]);
        const semestre = matiere.length > 0 ? matiere[0].semestre : 1;
        const annee = "2023-2024";

        await connection.query(
          'INSERT INTO RESULTATS (id, student_id, matiere_id, semestre, note_ds, note_tp, note_exam, moyenne_finale, valide, annee_universitaire) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          [resultId, student_id, matiereId, semestre, ds, tp, exam, moyenne, valide, annee]
        );
      }
    }

    await connection.commit();
    res.json({ success: true });
  } catch (error) {
    await connection.rollback();
    console.error('Notes Save Error:', error);
    res.status(500).json({ error: 'Server error' });
  } finally {
    connection.release();
  }
});

export default router;
