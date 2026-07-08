import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

// For Android emulator use 10.0.2.2, for physical device use your PC's local IP
const API_BASE = Platform.OS === 'android' 
  ? 'http://10.114.222.43:5000/api' 
  : 'http://localhost:5000/api';

const getToken = async () => {
  try {
    return await SecureStore.getItemAsync('token');
  } catch {
    return null;
  }
};

const setToken = async (token) => {
  try {
    await SecureStore.setItemAsync('token', token);
  } catch (e) {
    console.warn('SecureStore unavailable, using memory');
  }
};

const removeToken = async () => {
  try {
    await SecureStore.deleteItemAsync('token');
  } catch (e) {
    console.warn('SecureStore unavailable');
  }
};

const getHeaders = async () => {
  const token = await getToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const getAuthOnlyHeaders = async () => {
  const token = await getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export const api = {
  auth: {
    login: async (email, password) => {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Connexion échouée');
      }
      const data = await res.json();
      if (data.token) await setToken(data.token);
      return data;
    },
    me: async () => {
      const headers = await getHeaders();
      const res = await fetch(`${API_BASE}/students/me`, { headers });
      if (!res.ok) {
        await removeToken();
        throw new Error('Session expired');
      }
      return res.json();
    },
    logout: async () => {
      await removeToken();
    },
  },

  registration: {
    submit: async (studentInfo) => {
      const headers = await getHeaders();
      const res = await fetch(`${API_BASE}/inscriptions`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ studentInfo }),
      });
      if (!res.ok) throw new Error('Submission failed');
      return res.json();
    },
    uploadDocument: async (documentId, fileUri, fileName) => {
      const authHeaders = await getAuthOnlyHeaders();
      const formData = new FormData();
      formData.append('documentId', documentId);
      formData.append('file', {
        uri: fileUri,
        name: fileName || 'document.pdf',
        type: 'application/octet-stream',
      });
      const res = await fetch(`${API_BASE}/inscriptions/documents`, {
        method: 'POST',
        headers: authHeaders,
        body: formData,
      });
      if (!res.ok) throw new Error('Upload failed');
      return res.json();
    },
    getStatus: async () => {
      const headers = await getHeaders();
      const res = await fetch(`${API_BASE}/inscriptions/me`, { headers });
      if (!res.ok) throw new Error('Failed to fetch status');
      
      // Map new spec to old frontend expected keys
      const data = await res.json();
      return {
        registrationStatus: data.statut || 'not_started',
        adminFeedback: data.admin_feedback || '',
        annee_universitaire: data.annee_universitaire || '',
        reviewed_at: data.reviewed_at || null,
        documents: (data.documents || []).map(d => ({
          type: d.document_type,
          url: d.file_url,
          statut: d.statut
        }))
      };
    },
  },

  academic: {
    getSchedule: async () => {
      const headers = await getHeaders();
      const res = await fetch(`${API_BASE}/schedules/me`, { headers });
      if (!res.ok) throw new Error('Failed to fetch schedule');
      
      const data = await res.json();
      // map JSON spec to old frontend format for now
      return data.map(s => ({
        id: s.id,
        day: s.jour_semaine,
        timeStart: s.heure_debut ? s.heure_debut.substring(0, 5) : '',
        timeEnd: s.heure_fin ? s.heure_fin.substring(0, 5) : '',
        teacher: s.nom_professeur,
        room: s.salle,
        type: s.type_seance,
        subjectName: s.matiere ? s.matiere.nom : ''
      }));
    },
    getAbsences: async () => {
      const headers = await getHeaders();
      const res = await fetch(`${API_BASE}/absences/me`, { headers });
      if (!res.ok) throw new Error('Failed to fetch absences');
      const data = await res.json();
      return data.map(a => ({
        id: a.id,
        date: a.date_absence,
        justified: a.justifie,
        status: a.statut_justif,
        justifStatut: a.justif_statut || null,
        type: a.emploi_du_temps ? a.emploi_du_temps.type_seance : '',
        subjectName: a.emploi_du_temps && a.emploi_du_temps.matiere ? a.emploi_du_temps.matiere.nom : '',
        subjectCode: ''
      }));
    },
    justifyAbsence: async (absenceId, motif, fileUri, fileName) => {
      const authHeaders = await getAuthOnlyHeaders();
      const formData = new FormData();
      formData.append('motif', motif || 'Certificat médical');
      formData.append('certificate', {
        uri: fileUri,
        name: fileName || 'certificate.pdf',
        type: 'application/octet-stream',
      });
      const res = await fetch(`${API_BASE}/absences/${absenceId}/justificatifs`, {
        method: 'POST',
        headers: authHeaders,
        body: formData,
      });
      if (!res.ok) throw new Error('Justify failed');
      return res.json();
    },
    getCourses: async () => {
      const headers = await getHeaders();
      // Fetch both courses and library to map to old response
      const [coursesRes, libraryRes] = await Promise.all([
        fetch(`${API_BASE}/courses/me`, { headers }),
        fetch(`${API_BASE}/library`, { headers })
      ]);
      
      if (!coursesRes.ok || !libraryRes.ok) throw new Error('Failed to fetch courses');
      
      const coursesData = await coursesRes.json();
      const libraryData = await libraryRes.json();
      
      // Preserve the nested structure for the new UI
      const courses = coursesData.map(m => ({
        id: m.id,
        subjectName: m.nom,
        type: m.type,
        coefficient: m.coefficient,
        ressources: (m.ressources || []).map(r => ({
          id: r.id,
          title: r.titre,
          type: r.type_ressource,
          url: r.file_url,
          size: r.taille_mo
        }))
      }));
      
      return { courses, library: libraryData };
    },
    getResults: async () => {
      const headers = await getHeaders();
      const res = await fetch(`${API_BASE}/results/me`, { headers });
      if (!res.ok) throw new Error('Failed to fetch results');
      const data = await res.json();
      return (data.grades || []).map(g => ({
        id: g.id,
        semester: data.semestre,
        ds: g.note_ds,
        exam: g.note_exam,
        tp: g.note_tp,
        final_grade: g.moyenne_finale,
        passed: g.valide,
        year: data.annee_universitaire,
        subjectName: g.matiere ? g.matiere.nom : '',
        subjectCode: '',
        coef: g.matiere ? g.matiere.coefficient : 1,
        credits: g.matiere ? g.matiere.credits_ects : 0
      }));
    },
  },

  admin: {
    getDossiers: async () => {
      const headers = await getHeaders();
      const res = await fetch(`${API_BASE}/admin/dossiers`, { headers });
      if (!res.ok) throw new Error('Failed to fetch dossiers');
      return res.json();
    },
    reviewDossier: async (inscriptionId, action, feedback) => {
      const headers = await getHeaders();
      const res = await fetch(`${API_BASE}/admin/dossiers/${inscriptionId}/review`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ action, feedback }),
      });
      if (!res.ok) throw new Error('Review failed');
      return res.json();
    },
  },

  announcements: {
    getAll: async () => {
      const headers = await getHeaders();
      const res = await fetch(`${API_BASE}/announcements`, { headers });
      if (!res.ok) throw new Error('Failed to fetch announcements');
      return res.json();
    },
  },

  reclamations: {
    getAll: async () => {
      const headers = await getHeaders();
      const res = await fetch(`${API_BASE}/reclamations/me`, { headers });
      if (!res.ok) throw new Error('Failed to fetch reclamations');
      const data = await res.json();
      // map to old shape
      return {
        count: data.length,
        reclamations: data.map(r => ({
          id: r.id,
          reference: r.reference_code,
          category: r.type_reclamation,
          subject: r.titre,
          status: r.statut,
          submittedAt: r.submitted_at
        }))
      };
    },
    submit: async (category, subject, description, fileUri, fileName) => {
      const authHeaders = await getAuthOnlyHeaders();
      const formData = new FormData();
      formData.append('type_reclamation', category);
      formData.append('titre', subject);
      formData.append('description', description);
      if (fileUri) {
        formData.append('attachment', {
          uri: fileUri,
          name: fileName || 'attachment.pdf',
          type: 'application/octet-stream',
        });
      }
      const res = await fetch(`${API_BASE}/reclamations`, {
        method: 'POST',
        headers: authHeaders,
        body: formData,
      });
      if (!res.ok) throw new Error('Reclamation submission failed');
      return res.json();
    },
  },

  student: {
    getCard: async () => {
      const headers = await getAuthOnlyHeaders();
      const res = await fetch(`${API_BASE}/students/me/card`, { headers });
      if (!res.ok) throw new Error('Failed to fetch card');
      return res.json();
    },
  },
};
