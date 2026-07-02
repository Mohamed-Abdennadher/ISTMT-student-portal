import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
  Linking,
  Platform,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { GlobalHeader, SectionTitle } from '../components/PageHeader';
const REQUIRED_DOCUMENTS = [
  { id: 'recu_paiement', name: 'Reçu de paiement', icon: 'receipt-outline' },
  { id: 'cin', name: 'Copie de la CIN', icon: 'card-outline' },
  { id: 'photo', name: "Photo d'identité", icon: 'camera-outline' },
  { id: 'releves_notes', name: 'Relevés de notes', icon: 'document-text-outline' },
];

const CATEGORY_LABELS = {
  NOTE_EXAMEN: 'NOTE D\'EXAMEN',
  ABSENCE: 'ABSENCE',
  DOCUMENT: 'DOCUMENT',
  EMPLOI_DU_TEMPS: 'EMPLOI DU TEMPS',
  AUTRE: 'AUTRE',
};

const CATEGORY_COLORS = {
  NOTE_EXAMEN: { bg: '#D32F2F', text: '#fff' },
  ABSENCE: { bg: '#f59e0b', text: '#fff' },
  DOCUMENT: { bg: '#1A237E', text: '#fff' },
  EMPLOI_DU_TEMPS: { bg: '#7c3aed', text: '#fff' },
  AUTRE: { bg: '#64748b', text: '#fff' },
};

const STATUS_LABELS = {
  en_cours: 'En cours de traitement',
  traitee: 'Traitée',
  refusee: 'Refusée',
};

const STATUS_COLORS = {
  en_cours: { bg: '#fef3c7', text: '#92400e', border: '#fde68a' },
  traitee: { bg: '#dcfce7', text: '#166534', border: '#bbf7d0' },
  refusee: { bg: '#fef2f2', text: '#991b1b', border: '#fecaca' },
};

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  const months = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

function formatDateShort(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
}

// ─── VALIDATED ADMIN VIEW ────────────────────────────────────────────────────────
function ValidatedAdminView({ student, anneeUniversitaire, reviewedAt, status, onRefreshGlobal }) {
  const [reclamations, setReclamations] = useState([]);
  const [reclamationCount, setReclamationCount] = useState(0);
  const [loading, setLoading] = useState(true);

  // Modal State
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [recType, setRecType] = useState('NOTE_EXAMEN');
  const [recTitle, setRecTitle] = useState('');
  const [recDesc, setRecDesc] = useState('');
  const [recFile, setRecFile] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    loadReclamations();
  }, []);

  const loadReclamations = async () => {
    try {
      const data = await api.reclamations.getAll();
      setReclamations(data.reclamations || []);
      setReclamationCount(data.count || 0);
    } catch (e) {
      console.error('Load reclamations error:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleGeneratePdf = async (docName) => {
    try {
      const isAttestation = docName === "Attestation d'Inscription";
      const studentName = `${student?.nom || ''} ${student?.prenom || ''}`.trim() || 'Étudiant';
      const studentCin = student?.cin || 'N/A';
      const studentSpecialty = student?.specialty || 'N/A';
      const studentEmail = student?.email || 'N/A';
      
      const htmlContent = `
        <html>
          <head>
            <style>
              body { font-family: 'Helvetica', 'Arial', sans-serif; padding: 40px; color: #333; }
              .header { text-align: center; border-bottom: 2px solid #D32F2F; padding-bottom: 20px; margin-bottom: 30px; }
              .logo { font-size: 24px; font-weight: bold; color: #1A237E; }
              .university { font-size: 16px; color: #555; margin-top: 5px; }
              .title { text-align: center; font-size: 22px; font-weight: bold; margin-bottom: 40px; text-transform: uppercase; }
              .content { font-size: 14px; line-height: 1.6; }
              .info-group { margin-bottom: 15px; }
              .label { font-weight: bold; width: 150px; display: inline-block; }
              .footer { margin-top: 60px; font-size: 12px; text-align: center; color: #777; border-top: 1px solid #ddd; padding-top: 20px; }
              .signature-area { margin-top: 50px; text-align: right; }
              .signature-title { font-weight: bold; }
            </style>
          </head>
          <body>
            <div class="header">
              <div class="logo">ISTMT</div>
              <div class="university">Institut Supérieur des Technologies Médicales de Tunis</div>
              <div class="university">Année Universitaire ${anneeUniversitaire || new Date().getFullYear() + '/' + (new Date().getFullYear() + 1)}</div>
            </div>
            
            <div class="title">${docName}</div>
            
            <div class="content">
              ${isAttestation ? `
                <p>Le Directeur de l'Institut Supérieur des Technologies Médicales de Tunis atteste par la présente que l'étudiant(e) :</p>
              ` : `
                <p>Dossier complet d'inscription pour l'étudiant(e) :</p>
              `}
              
              <div class="info-group">
                <span class="label">Nom et Prénom :</span> ${studentName}
              </div>
              <div class="info-group">
                <span class="label">N° de CIN :</span> ${studentCin}
              </div>
              <div class="info-group">
                <span class="label">Spécialité :</span> ${studentSpecialty}
              </div>
              <div class="info-group">
                <span class="label">Email :</span> ${studentEmail}
              </div>
              <div class="info-group">
                <span class="label">Statut :</span> Inscrit(e)
              </div>
              
              ${isAttestation ? `
                <p style="margin-top: 30px;">Est régulièrement inscrit(e) à l'établissement pour l'année universitaire en cours.</p>
                <p>La présente attestation est délivrée à l'intéressé(e) pour servir et valoir ce que de droit.</p>
              ` : `
                <p style="margin-top: 30px;">Ce document récapitule les informations fournies lors de l'inscription en ligne. Il tient lieu de fiche d'inscription provisoire.</p>
              `}
              
              <div class="signature-area">
                <div class="signature-title">L'Administration</div>
                <div style="margin-top: 20px; font-style: italic; color: #999;">[Signature Électronique]</div>
              </div>
            </div>
            
            <div class="footer">
              Ce document est généré électroniquement via l'application mobile de l'ISTMT le ${new Date().toLocaleDateString('fr-FR')}.
            </div>
          </body>
        </html>
      `;

      const { uri } = await Print.printToFileAsync({
        html: htmlContent,
      });

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          dialogTitle: 'Télécharger le document',
          UTI: 'com.adobe.pdf'
        });
      } else {
        Alert.alert('Erreur', "Le partage n'est pas disponible sur cet appareil");
      }
    } catch (error) {
      console.error(error);
      Alert.alert('Erreur', 'Impossible de générer le PDF');
    }
  };

  const pickRecFile = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/jpeg', 'image/png'],
        copyToCacheDirectory: true,
      });
      if (!res.canceled && res.assets && res.assets.length > 0) {
        setRecFile(res.assets[0]);
      }
    } catch (err) {
      console.warn(err);
    }
  };

  const submitReclamation = async () => {
    if (!recTitle.trim() || !recDesc.trim()) {
      Alert.alert('Erreur', 'Veuillez remplir le titre et la description.');
      return;
    }
    setIsSubmitting(true);
    try {
      await api.reclamations.submit(recType, recTitle, recDesc, recFile?.uri, recFile?.name);
      Alert.alert('Succès', 'Votre réclamation a été transmise.');
      setIsModalVisible(false);
      setRecTitle('');
      setRecDesc('');
      setRecFile(null);
      setRecType('NOTE_EXAMEN');
      loadReclamations();
    } catch (error) {
      Alert.alert('Erreur', error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRefresh = async () => {
    await loadReclamations();
    if (onRefreshGlobal) await onRefreshGlobal();
  };

  return (
    <View style={vs.container}>
      {/* ── Sticky Header ── */}
      <GlobalHeader onRefresh={handleRefresh} />

      <ScrollView 
        style={vs.scroll} 
        contentContainerStyle={vs.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Section Title ── */}
        <SectionTitle badge="DOCUMENTS & SCOLARITÉ" title="Administration & Requêtes" icon="document-text" />

        {/* ── Status & University Info Card ── */}
        <View style={vs.infoCard}>
          <View style={vs.infoCardHeader}>
            <View style={vs.redDot} />
            <Text style={vs.infoCardTitle}>STATUT & INFORMATIONS{'\n'}UNIVERSITAIRES</Text>
          </View>

          {/* État d'inscription */}
          <View style={vs.infoRow}>
            <Text style={vs.infoLabel}>ÉTAT D'INSCRIPTION</Text>
            <View style={vs.infoValueRow}>
              <Ionicons name="checkmark-circle" size={20} color="#16a34a" />
              <Text style={vs.infoValueBold}> {status === 'approuve' || status === 'approved' || status === 'valide' ? 'APPROUVÉ' : 'NON VALIDE'}</Text>
            </View>
            <Text style={vs.infoSubtext}>Dossier complet</Text>
          </View>

          <View style={vs.infoDivider} />

          {/* Année universitaire */}
          <View style={vs.infoRow}>
            <Text style={vs.infoLabel}>ANNÉE UNIVERSITAIRE</Text>
            <View style={vs.infoValueRow}>
              <Ionicons name="calendar" size={18} color="#1A237E" />
              <Text style={vs.infoValueBold}> {anneeUniversitaire || `${new Date().getFullYear()}/${new Date().getFullYear() + 1}`}</Text>
            </View>
            <Text style={vs.infoSubtext}>Semestres S1 & S2</Text>
          </View>

          <View style={vs.infoDivider} />

          {/* Date de validation */}
          <View style={vs.infoRow}>
            <Text style={vs.infoLabel}>DATE DE VALIDATION</Text>
            <Text style={vs.infoValueBold}>{formatDate(reviewedAt || new Date().toISOString())}</Text>
            <Text style={vs.infoSubtext}>Validation par l'administration</Text>
          </View>
        </View>

        {/* ── Documents Administratifs ── */}
        <View style={vs.docSection}>
          <View style={vs.docSectionHeader}>
            <View style={vs.redDot} />
            <View style={{ flex: 1 }}>
              <Text style={vs.docSectionTitle}>DOCUMENTS ADMINISTRATIFS{'\n'}DISPONIBLES</Text>
              <Text style={vs.docSectionSubtitle}>
                Générez et téléchargez vos documents certifiés avec signature électronique.
              </Text>
            </View>
          </View>

          {/* Attestation d'Inscription */}
          <TouchableOpacity style={vs.docCard} onPress={() => handleGeneratePdf("Attestation d'Inscription")}>
            <View style={vs.docCardLeft}>
              <View style={vs.docIcon}>
                <Ionicons name="document-text" size={22} color="#D32F2F" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={vs.docCardTitle}>Attestation d'Inscription</Text>
                <Text style={vs.docCardDesc}>Document officiel confirmant votre parcours à l'ISTMT.</Text>
              </View>
            </View>
            <View style={vs.pdfBadge}>
              <Ionicons name="download-outline" size={14} color="#fff" />
              <Text style={vs.pdfBadgeText}> PDF</Text>
            </View>
          </TouchableOpacity>

          {/* Dossier Complet d'Inscription */}
          <TouchableOpacity style={vs.docCard} onPress={() => handleGeneratePdf("Dossier Complet d'Inscription")}>
            <View style={vs.docCardLeft}>
              <View style={vs.docIcon}>
                <Ionicons name="checkmark-circle" size={22} color="#16a34a" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={vs.docCardTitle}>Dossier Complet d'Inscription</Text>
                <Text style={vs.docCardDesc}>Copie complète de votre fiche d'inscription provisoire.</Text>
              </View>
            </View>
            <View style={vs.pdfBadge}>
              <Ionicons name="download-outline" size={14} color="#fff" />
              <Text style={vs.pdfBadgeText}> PDF</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* ── Reclamations History ── */}
        <View style={vs.recSection}>
          <View style={vs.recSectionHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', flex: 1 }}>
              <View style={[vs.redDot, { backgroundColor: '#f59e0b' }]} />
              <View style={{ flex: 1 }}>
                <Text style={vs.recSectionTitle}>HISTORIQUE DE VOS{'\n'}RÉCLAMATIONS</Text>
                <Text style={vs.recSectionSubtitle}>
                  Suivez l'état d'avancement de vos requêtes soumises.
                </Text>
              </View>
            </View>
            <View style={vs.countBadge}>
              <Text style={vs.countBadgeNum}>{reclamationCount}</Text>
              <Text style={vs.countBadgeText}>Demande(s)</Text>
            </View>
          </View>

          {loading ? (
            <ActivityIndicator size="small" color="#1A237E" style={{ marginVertical: 20 }} />
          ) : reclamations.length === 0 ? (
            <View style={vs.emptyRec}>
              <Ionicons name="chatbox-ellipses-outline" size={36} color="#cbd5e1" />
              <Text style={vs.emptyRecText}>Aucune réclamation soumise</Text>
              <Text style={vs.emptyRecSub}>Vos demandes apparaîtront ici.</Text>
            </View>
          ) : (
            reclamations.map((rec) => (
              <ReclamationCard key={rec.id} rec={rec} />
            ))
          )}
        </View>

        {/* Bottom spacing */}
        <View style={{ height: 30 }} />
      </ScrollView>

      {/* ── Floating Chat Button ── */}
      <TouchableOpacity style={vs.fab} activeOpacity={0.85} onPress={() => setIsModalVisible(true)}>
        <Ionicons name="chatbubble-ellipses" size={24} color="#fff" />
      </TouchableOpacity>

      {/* ── Reclamation Modal ── */}
      <Modal visible={isModalVisible} animationType="fade" transparent={true} onRequestClose={() => setIsModalVisible(false)}>
        <View style={rm.overlay}>
          <View style={rm.modalContainer}>
            {/* Modal Header */}
            <View style={rm.header}>
              <View style={rm.headerLeft}>
                <View style={rm.headerIconBox}>
                  <Ionicons name="chatbox-ellipses" size={20} color="#dc2626" />
                </View>
                <View>
                  <Text style={rm.headerTitle}>Nouvelle Réclamation</Text>
                  <Text style={rm.headerSub}>Traitement prioritaire par le service scolarité</Text>
                </View>
              </View>
              <TouchableOpacity onPress={() => setIsModalVisible(false)} style={rm.closeBtn}>
                <Ionicons name="close" size={24} color="#fff" />
              </TouchableOpacity>
            </View>

            {/* Modal Body */}
            <ScrollView style={rm.body} showsVerticalScrollIndicator={false}>
              
              {/* Type Selection */}
              <Text style={rm.sectionTitle}>TYPE DE RÉCLAMATION</Text>
              <View style={rm.typeGrid}>
                {[
                  { id: 'NOTE_EXAMEN', title: "Note d'Examen", sub: "Examen, TP, DS, Note de module", icon: "document-text" },
                  { id: 'EMPLOI_DU_TEMPS', title: "Emploi du Temps", sub: "Conflits d'horaires, salles, groupes", icon: "calendar" },
                  { id: 'ABSENCE', title: "Absence", sub: "Justification non saisie, erreur de présence", icon: "warning" },
                  { id: 'AUTRE', title: "Autre demande", sub: "Problèmes divers ou administratifs", icon: "help-circle" },
                ].map(cat => {
                  const isSelected = recType === cat.id;
                  return (
                    <TouchableOpacity 
                      key={cat.id} 
                      style={[rm.typeCard, isSelected && rm.typeCardSelected]}
                      onPress={() => setRecType(cat.id)}
                    >
                      <View style={rm.typeIconRow}>
                        <Ionicons name={cat.icon} size={18} color={isSelected ? "#dc2626" : "#64748b"} />
                        <Text style={[rm.typeTitle, isSelected && rm.typeTitleSelected]}>{cat.title}</Text>
                      </View>
                      <Text style={[rm.typeSub, isSelected && rm.typeSubSelected]}>{cat.sub}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Title Input */}
              <Text style={rm.sectionTitle}>TITRE DE LA RÉCLAMATION</Text>
              <TextInput
                style={rm.input}
                placeholder="Ex: Erreur de saisie note d'Instrumentation..."
                placeholderTextColor="#94a3b8"
                value={recTitle}
                onChangeText={setRecTitle}
              />

              {/* Description Input */}
              <Text style={rm.sectionTitle}>DESCRIPTION DÉTAILLÉE</Text>
              <TextInput
                style={[rm.input, rm.textArea]}
                placeholder="Veuillez exposer de manière claire et concise l'objet de votre réclamation. Indiquez la matière concernée, le semestre..."
                placeholderTextColor="#94a3b8"
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                value={recDesc}
                onChangeText={setRecDesc}
              />

              {/* File Upload */}
              <Text style={rm.sectionTitle}>PIÈCE JOINTE (OPTIONNELLE)</Text>
              <TouchableOpacity style={rm.uploadZone} onPress={pickRecFile}>
                <Ionicons name="cloud-upload-outline" size={32} color="#64748b" />
                {recFile ? (
                  <Text style={rm.uploadTextSuccess}>{recFile.name}</Text>
                ) : (
                  <>
                    <Text style={rm.uploadText}>Faites glisser votre fichier ou <Text style={rm.uploadLink}>parcourez</Text></Text>
                    <Text style={rm.uploadSub}>Format autorisé : PDF, JPG, PNG (Max. 5 Mo)</Text>
                  </>
                )}
              </TouchableOpacity>

              <View style={{ height: 20 }} />
            </ScrollView>

            {/* Modal Footer */}
            <View style={rm.footer}>
              <TouchableOpacity style={rm.btnCancel} onPress={() => setIsModalVisible(false)}>
                <Text style={rm.btnCancelText}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity style={rm.btnSubmit} onPress={submitReclamation} disabled={isSubmitting}>
                {isSubmitting ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <>
                    <Ionicons name="paper-plane-outline" size={18} color="#fff" style={{ marginRight: 6 }} />
                    <Text style={rm.btnSubmitText}>Transmettre</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// ─── RECLAMATION CARD ────────────────────────────────────────────────────────────
function ReclamationCard({ rec }) {
  const catColor = CATEGORY_COLORS[rec.category] || CATEGORY_COLORS.AUTRE;
  const catLabel = CATEGORY_LABELS[rec.category] || rec.category;
  const statusColor = STATUS_COLORS[rec.status] || STATUS_COLORS.en_cours;
  const statusLabel = STATUS_LABELS[rec.status] || rec.status;

  return (
    <View style={rc.card}>
      {/* Top row: Reference + Status */}
      <View style={rc.topRow}>
        <Text style={rc.reference}>{rec.reference}</Text>
        <View style={[rc.statusBadge, { backgroundColor: statusColor.bg, borderColor: statusColor.border }]}>
          <Text style={[rc.statusText, { color: statusColor.text }]}>{statusLabel}</Text>
        </View>
      </View>

      {/* Category badge */}
      <View style={[rc.catBadge, { backgroundColor: catColor.bg }]}>
        <Text style={[rc.catText, { color: catColor.text }]}>{catLabel}</Text>
      </View>

      {/* Subject */}
      <Text style={rc.subject}>{rec.subject}</Text>

      {/* Bottom row: Date + Attachment */}
      <View style={rc.bottomRow}>
        <View>
          <Text style={rc.dateLabel}>Soumise le :</Text>
          <Text style={rc.dateValue}>{formatDateShort(rec.submittedAt)}</Text>
        </View>
        {rec.attachmentName && (
          <View style={rc.attachBadge}>
            <Ionicons name="attach" size={14} color="#64748b" />
            <Text style={rc.attachText} numberOfLines={1}>{rec.attachmentName}</Text>
          </View>
        )}
      </View>

      {/* Admin response (if any) */}
      {rec.adminResponse && (
        <View style={rc.responseBox}>
          <Text style={rc.responseLabel}>Réponse de l'administration :</Text>
          <Text style={rc.responseText}>{rec.adminResponse}</Text>
        </View>
      )}
    </View>
  );
}

// ─── MAIN EXPORT ─────────────────────────────────────────────────────────────────
export default function InscriptionScreen() {
  const { student, registrationStatus, setRegistrationStatus } = useAuth();
  const [step, setStep] = useState(0); // 0: Info, 1: Reglement, 2: Documents, 3: Review
  const [loading, setLoading] = useState(false);
  const [statusLoading, setStatusLoading] = useState(true);
  const [adminFeedback, setAdminFeedback] = useState('');
  const [anneeUniversitaire, setAnneeUniversitaire] = useState('');
  const [reviewedAt, setReviewedAt] = useState(null);
  const [uploadedDocs, setUploadedDocs] = useState({});
  const [acceptedRules, setAcceptedRules] = useState(false);

  // Form fields
  const [lastName, setLastName] = useState(student?.nom || '');
  const [firstName, setFirstName] = useState(student?.prenom || '');
  const [birthDate, setBirthDate] = useState('');
  const [birthPlace, setBirthPlace] = useState('');
  const [cin, setCin] = useState(student?.cin || '');
  const [email, setEmail] = useState(student?.email || '');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');

  useEffect(() => {
    loadStatus();
  }, []);

  const loadStatus = async () => {
    try {
      const data = await api.registration.getStatus();
      setRegistrationStatus(data.registrationStatus);
      setAdminFeedback(data.adminFeedback || '');
      setAnneeUniversitaire(data.annee_universitaire || '');
      setReviewedAt(data.reviewed_at || null);
      // Mark already uploaded docs
      const docMap = {};
      (data.documents || []).forEach(d => { docMap[d.type] = true; });
      setUploadedDocs(docMap);
    } catch (e) {
      console.error(e);
    } finally {
      setStatusLoading(false);
    }
  };

  const handlePickDocument = async (docId) => {
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: '*/*' });
      if (!result.canceled && result.assets?.length > 0) {
        const file = result.assets[0];
        setLoading(true);
        await api.registration.uploadDocument(docId, file.uri, file.name);
        setUploadedDocs(prev => ({ ...prev, [docId]: true }));
        Alert.alert('Succès', 'Document téléversé avec succès.');
      }
    } catch (e) {
      Alert.alert('Erreur', 'Échec du téléversement.');
    } finally {
      setLoading(false);
    }
  };

  const handleNextStep0 = () => {
    if (!firstName.trim() || !lastName.trim() || !birthDate.trim() || !birthPlace.trim() || !cin.trim() || !email.trim() || !phone.trim() || !address.trim()) {
      Alert.alert('Champs obligatoires', 'Veuillez remplir tous les champs avant de continuer.');
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      Alert.alert('Email invalide', 'Veuillez entrer une adresse email valide.');
      return;
    }
    setStep(1);
  };

  const handleNextStep2 = () => {
    const missingDocs = REQUIRED_DOCUMENTS.filter(doc => !uploadedDocs[doc.id]);
    if (missingDocs.length > 0) {
      Alert.alert('Documents manquants', 'Veuillez téléverser tous les documents requis avant de continuer.');
      return;
    }
    setStep(3);
  };

  const handleSubmit = async () => {
    if (!firstName.trim() || !lastName.trim() || !birthDate.trim() || !birthPlace.trim() || !cin.trim() || !email.trim() || !phone.trim() || !address.trim()) {
      Alert.alert('Erreur', 'Veuillez remplir tous les champs personnels.');
      return;
    }
    const missingDocs = REQUIRED_DOCUMENTS.filter(doc => !uploadedDocs[doc.id]);
    if (missingDocs.length > 0) {
      Alert.alert('Erreur', 'Veuillez téléverser tous les documents requis.');
      return;
    }
    
    setLoading(true);
    try {
      await api.registration.submit({
        firstName,
        lastName,
        birthDate,
        birthPlace,
        cin,
        email,
        phone,
        address,
        specialty: student?.specialty || '',
      });
      setRegistrationStatus('pending');
      Alert.alert('Dossier soumis', 'Votre dossier a été envoyé pour vérification.');
    } catch (e) {
      Alert.alert('Erreur', 'Échec de la soumission.');
    } finally {
      setLoading(false);
    }
  };

  if (statusLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#1A237E" />
      </View>
    );
  }

  // ─── VALIDATED STATE → Show rich admin view ────────────────────────────────────
  const isSuccess = ['approved', 'APPROVED', 'approuve', 'valide'].includes(registrationStatus);
  if (isSuccess) {
    return <ValidatedAdminView student={student} anneeUniversitaire={anneeUniversitaire} reviewedAt={reviewedAt} status={registrationStatus} onRefreshGlobal={loadStatus} />;
  }

  // ─── PENDING / REJECTED STATE ──────────────────────────────────────────────────
  if (['pending', 'en_attente', 'rejected', 'REJECTED', 'refuse', 'rejete'].includes(registrationStatus)) {
    const isError = ['rejected', 'REJECTED', 'refuse', 'rejete'].includes(registrationStatus);
    const isPending = ['pending', 'en_attente'].includes(registrationStatus);

    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
        <View style={styles.statusCard}>
          <View style={[
            styles.statusBadge,
            isError && styles.statusRejected,
            isPending && styles.statusPending,
          ]}>
            <Ionicons
              name={isError ? 'close-circle' : 'time'}
              size={48}
              color={isError ? '#dc2626' : '#f59e0b'}
            />
          </View>
          <Text style={styles.statusTitle}>
            {isError ? 'Dossier Refusé' : 'En cours de vérification'}
          </Text>
          <Text style={styles.statusDesc}>
            {isError
              ? 'Votre dossier a été rejeté. Consultez le retour ci-dessous.'
              : 'Votre dossier est en attente de vérification par la scolarité.'}
          </Text>
          {adminFeedback ? (
            <View style={styles.feedbackBox}>
              <Text style={styles.feedbackLabel}>Retour de l'administration:</Text>
              <Text style={styles.feedbackText}>{adminFeedback}</Text>
            </View>
          ) : null}
          {isError && (
            <TouchableOpacity
              style={styles.retryBtn}
              onPress={() => { setRegistrationStatus('en_cours'); setStep(0); }}
            >
              <Text style={styles.retryBtnText}>Resoumettre le dossier</Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
    );
  }

  // ─── REGISTRATION FORM (not_started / en_cours) ────────────────────────────────
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
      {/* Step Indicators */}
      <View style={styles.stepRow}>
        {['Informations', 'Règlement', 'Documents', 'Vérification'].map((s, i) => (
          <TouchableOpacity key={i} onPress={() => setStep(i)} style={styles.stepItem}>
            <View style={[styles.stepCircle, step === i && styles.stepCircleActive, step > i && styles.stepCircleDone]}>
              {step > i ? (
                <Ionicons name="checkmark" size={14} color="#fff" />
              ) : (
                <Text style={[styles.stepNum, step === i && styles.stepNumActive]}>{i + 1}</Text>
              )}
            </View>
            <Text style={[styles.stepLabel, step === i && styles.stepLabelActive]}>{s}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Step 0: Personal Info */}
      {step === 0 && (
        <View style={styles.formCard}>
          <Text style={styles.sectionTitle}>Informations Personnelles</Text>
          {[
            { label: 'Nom', value: lastName, setter: setLastName, icon: 'person-outline' },
            { label: 'Prénom', value: firstName, setter: setFirstName, icon: 'person-outline' },
            { label: 'Date de naissance', value: birthDate, setter: setBirthDate, icon: 'calendar-outline', placeholder: 'JJ/MM/AAAA' },
            { label: 'Lieu de naissance', value: birthPlace, setter: setBirthPlace, icon: 'location-outline' },
            { label: 'N° CIN', value: cin, setter: setCin, icon: 'card-outline' },
            { label: 'Email', value: email, setter: setEmail, icon: 'mail-outline', keyboard: 'email-address' },
            { label: 'Téléphone', value: phone, setter: setPhone, icon: 'call-outline', keyboard: 'phone-pad' },
            { label: 'Adresse', value: address, setter: setAddress, icon: 'home-outline' },
          ].map((f, i) => (
            <View key={i} style={styles.inputGroup}>
              <Text style={styles.inputLabel}>{f.label.toUpperCase()}</Text>
              <View style={styles.inputWrapper}>
                <Ionicons name={f.icon} size={16} color="#94a3b8" style={{ marginRight: 8 }} />
                <TextInput
                  style={styles.input}
                  value={f.value}
                  onChangeText={f.setter}
                  placeholder={f.placeholder || f.label}
                  placeholderTextColor="#cbd5e1"
                  keyboardType={f.keyboard || 'default'}
                  autoCapitalize={f.keyboard === 'email-address' ? 'none' : 'words'}
                />
              </View>
            </View>
          ))}
          <TouchableOpacity style={styles.nextBtn} onPress={handleNextStep0}>
            <Text style={styles.nextBtnText}>SUIVANT</Text>
            <Ionicons name="arrow-forward" size={18} color="#fff" />
          </TouchableOpacity>
        </View>
      )}

      {/* Step 1: Reglement */}
      {step === 1 && (
        <View style={styles.formCard}>
          <Text style={styles.sectionTitle}>Règlement Intérieur</Text>
          <ScrollView style={{ height: 150, backgroundColor: '#f8fafc', padding: 12, borderRadius: 10, borderWidth: 1, borderColor: '#e2e8f0', marginBottom: 16 }}>
            <Text style={{ fontSize: 12, color: '#475569', lineHeight: 20 }}>
              1. L'étudiant s'engage à respecter les horaires de cours et de TP/TD.{'\n\n'}
              2. La présence à toutes les séances est obligatoire. Toute absence doit être justifiée dans les 48 heures.{'\n\n'}
              3. Le port de la carte d'étudiant est obligatoire au sein de l'établissement.{'\n\n'}
              4. L'étudiant s'engage à respecter le matériel et les locaux de l'établissement.{'\n\n'}
              5. Tout acte de tricherie lors des examens entraînera des sanctions disciplinaires sévères.
            </Text>
          </ScrollView>
          <TouchableOpacity 
            style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16, gap: 10 }}
            onPress={() => setAcceptedRules(!acceptedRules)}
          >
            <View style={{ width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: acceptedRules ? '#16a34a' : '#cbd5e1', backgroundColor: acceptedRules ? '#16a34a' : '#fff', alignItems: 'center', justifyContent: 'center' }}>
              {acceptedRules && <Ionicons name="checkmark" size={16} color="#fff" />}
            </View>
            <Text style={{ fontSize: 13, color: '#1e293b', flex: 1, fontWeight: '600' }}>
              J'ai lu et j'accepte le règlement intérieur de l'ISTMT.
            </Text>
          </TouchableOpacity>

          <View style={styles.btnRow}>
            <TouchableOpacity style={styles.backBtn} onPress={() => setStep(0)}>
              <Ionicons name="arrow-back" size={18} color="#64748b" />
              <Text style={styles.backBtnText}>RETOUR</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.nextBtn, { marginTop: 0 }, !acceptedRules && { opacity: 0.5 }]} 
              onPress={() => setStep(2)}
              disabled={!acceptedRules}
            >
              <Text style={styles.nextBtnText}>SUIVANT</Text>
              <Ionicons name="arrow-forward" size={18} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Step 2: Document Upload */}
      {step === 2 && (
        <View style={styles.formCard}>
          <Text style={styles.sectionTitle}>Documents Requis</Text>
          {REQUIRED_DOCUMENTS.map((doc) => (
            <TouchableOpacity
              key={doc.id}
              style={[styles.docItem, uploadedDocs[doc.id] && styles.docItemDone]}
              onPress={() => handlePickDocument(doc.id)}
              disabled={loading}
            >
              <View style={styles.docLeft}>
                <Ionicons
                  name={uploadedDocs[doc.id] ? 'checkmark-circle' : doc.icon}
                  size={24}
                  color={uploadedDocs[doc.id] ? '#16a34a' : '#64748b'}
                />
                <View>
                  <Text style={styles.docName}>{doc.name}</Text>
                  <Text style={styles.docStatus}>
                    {uploadedDocs[doc.id] ? 'Téléversé ✓' : 'Appuyez pour choisir un fichier'}
                  </Text>
                </View>
              </View>
              <Ionicons name="cloud-upload-outline" size={20} color="#94a3b8" />
            </TouchableOpacity>
          ))}
          <View style={styles.btnRow}>
            <TouchableOpacity style={styles.backBtn} onPress={() => setStep(1)}>
              <Ionicons name="arrow-back" size={18} color="#64748b" />
              <Text style={styles.backBtnText}>RETOUR</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.nextBtn} onPress={handleNextStep2}>
              <Text style={styles.nextBtnText}>SUIVANT</Text>
              <Ionicons name="arrow-forward" size={18} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Step 3: Review & Submit */}
      {step === 3 && (
        <View style={styles.formCard}>
          <Text style={styles.sectionTitle}>Vérification & Soumission</Text>
          <View style={styles.reviewSection}>
            <Text style={styles.reviewLabel}>Nom complet</Text>
            <Text style={styles.reviewValue}>{firstName} {lastName}</Text>
          </View>
          <View style={styles.reviewSection}>
            <Text style={styles.reviewLabel}>Email</Text>
            <Text style={styles.reviewValue}>{email}</Text>
          </View>
          <View style={styles.reviewSection}>
            <Text style={styles.reviewLabel}>CIN</Text>
            <Text style={styles.reviewValue}>{cin || 'Non renseigné'}</Text>
          </View>
          <View style={styles.reviewSection}>
            <Text style={styles.reviewLabel}>Documents</Text>
            <Text style={styles.reviewValue}>
              {Object.keys(uploadedDocs).length} / {REQUIRED_DOCUMENTS.length} téléversés
            </Text>
          </View>

          <View style={styles.btnRow}>
            <TouchableOpacity style={styles.backBtn} onPress={() => setStep(2)}>
              <Ionicons name="arrow-back" size={18} color="#64748b" />
              <Text style={styles.backBtnText}>RETOUR</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.submitBtn, loading && { opacity: 0.7 }]}
              onPress={handleSubmit}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <>
                  <Ionicons name="send" size={18} color="#fff" />
                  <Text style={styles.submitBtnText}>SOUMETTRE</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      )}
    </ScrollView>
  );
}

// ─── VALIDATED VIEW STYLES ───────────────────────────────────────────────────────
const vs = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingTop: 10,
    paddingBottom: 100,
  },

  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  logoCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#1A237E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#1A237E',
    letterSpacing: 2,
  },
  logoSubtitle: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748b',
    letterSpacing: 1.5,
  },
  notifBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },

  // Section header
  sectionHeader: {
    marginBottom: 20,
  },
  sectionBadge: {
    backgroundColor: '#D32F2F',
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 6,
    marginBottom: 10,
  },
  sectionBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#1A237E',
    lineHeight: 28,
  },

  // Info Card
  infoCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  infoCardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 20,
    gap: 10,
  },
  redDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#D32F2F',
    marginTop: 6,
  },
  infoCardTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: '#1A237E',
    letterSpacing: 1,
    lineHeight: 18,
  },
  infoRow: {
    paddingVertical: 12,
  },
  infoLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#94a3b8',
    letterSpacing: 1.5,
    marginBottom: 6,
  },
  infoValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoValueBold: {
    fontSize: 16,
    fontWeight: '900',
    color: '#1e293b',
  },
  infoSubtext: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 2,
  },
  infoDivider: {
    height: 1,
    backgroundColor: '#f1f5f9',
  },

  // Documents section
  docSection: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  docSectionHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 18,
  },
  docSectionTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: '#1A237E',
    letterSpacing: 1,
    lineHeight: 18,
  },
  docSectionSubtitle: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 4,
    lineHeight: 16,
  },
  docCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
  },
  docCardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  docIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  docCardTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#1e293b',
  },
  docCardDesc: {
    fontSize: 10,
    color: '#94a3b8',
    marginTop: 2,
    lineHeight: 14,
  },
  pdfBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1A237E',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    marginLeft: 8,
  },
  pdfBadgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1,
  },

  // Reclamations section
  recSection: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  recSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  recSectionTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: '#1A237E',
    letterSpacing: 1,
    lineHeight: 18,
  },
  recSectionSubtitle: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 4,
    lineHeight: 16,
  },
  countBadge: {
    borderWidth: 1.5,
    borderColor: '#1A237E',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 6,
    alignItems: 'center',
    minWidth: 70,
  },
  countBadgeNum: {
    fontSize: 16,
    fontWeight: '900',
    color: '#1A237E',
  },
  countBadgeText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#64748b',
    letterSpacing: 0.5,
  },
  emptyRec: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  emptyRecText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#94a3b8',
    marginTop: 8,
  },
  emptyRecSub: {
    fontSize: 11,
    color: '#cbd5e1',
    marginTop: 4,
  },

  // FAB
  fab: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#8B1A1A',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
    shadowColor: '#8B1A1A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
  },
});

// ─── RECLAMATION CARD STYLES ─────────────────────────────────────────────────────
const rc = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  reference: {
    fontSize: 13,
    fontWeight: '800',
    color: '#64748b',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  catBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    marginBottom: 8,
  },
  catText: {
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1,
  },
  subject: {
    fontSize: 15,
    fontWeight: '800',
    color: '#1e293b',
    marginBottom: 10,
    lineHeight: 20,
  },
  quoteBox: {
    borderLeftWidth: 3,
    borderLeftColor: '#e2e8f0',
    paddingLeft: 12,
    paddingVertical: 8,
    backgroundColor: '#f8fafc',
    borderRadius: 6,
    marginBottom: 12,
  },
  quoteText: {
    fontSize: 12,
    color: '#475569',
    lineHeight: 18,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  dateLabel: {
    fontSize: 10,
    color: '#94a3b8',
    fontWeight: '600',
  },
  dateValue: {
    fontSize: 13,
    fontWeight: '800',
    color: '#1A237E',
  },
  attachBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    gap: 4,
    maxWidth: 180,
  },
  attachText: {
    fontSize: 10,
    color: '#64748b',
    fontWeight: '600',
  },
  responseBox: {
    backgroundColor: '#eff6ff',
    borderWidth: 1,
    borderColor: '#bfdbfe',
    borderRadius: 10,
    padding: 12,
    marginTop: 12,
  },
  responseLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#1e40af',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  responseText: {
    fontSize: 12,
    color: '#1e3a5f',
    lineHeight: 18,
  },
});

// ─── FORM / REGISTRATION STYLES ──────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  scrollContent: { padding: 16, paddingBottom: 40 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  stepRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 20,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  stepItem: { alignItems: 'center', gap: 4 },
  stepCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepCircleActive: { backgroundColor: '#1A237E' },
  stepCircleDone: { backgroundColor: '#16a34a' },
  stepNum: { fontSize: 12, fontWeight: '800', color: '#94a3b8' },
  stepNumActive: { color: '#fff' },
  stepLabel: { fontSize: 9, fontWeight: '700', color: '#94a3b8', letterSpacing: 1 },
  stepLabelActive: { color: '#1A237E' },
  formCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: '#1A237E',
    marginBottom: 16,
    letterSpacing: 1,
  },
  inputGroup: { marginBottom: 14 },
  inputLabel: { fontSize: 9, fontWeight: '900', color: '#64748b', letterSpacing: 2, marginBottom: 4 },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    paddingHorizontal: 12,
  },
  input: { flex: 1, paddingVertical: 10, fontSize: 13, color: '#1e293b' },
  nextBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1A237E',
    borderRadius: 10,
    paddingVertical: 12,
    gap: 6,
    marginTop: 8,
  },
  nextBtnText: { color: '#fff', fontSize: 12, fontWeight: '900', letterSpacing: 2 },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  backBtnText: { color: '#64748b', fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  btnRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  docItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
  },
  docItemDone: { borderColor: '#bbf7d0', backgroundColor: '#f0fdf4' },
  docLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  docName: { fontSize: 13, fontWeight: '700', color: '#1e293b' },
  docStatus: { fontSize: 10, color: '#94a3b8', marginTop: 2 },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#D32F2F',
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 20,
    gap: 6,
  },
  submitBtnText: { color: '#fff', fontSize: 12, fontWeight: '900', letterSpacing: 2 },
  reviewSection: {
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    paddingVertical: 10,
  },
  reviewLabel: { fontSize: 10, fontWeight: '800', color: '#94a3b8', letterSpacing: 1, textTransform: 'uppercase' },
  reviewValue: { fontSize: 14, fontWeight: '700', color: '#1e293b', marginTop: 2 },
  statusCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 30,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    elevation: 3,
  },
  statusBadge: { marginBottom: 16 },
  statusTitle: { fontSize: 18, fontWeight: '900', color: '#1e293b', marginBottom: 8 },
  statusDesc: { fontSize: 13, color: '#64748b', textAlign: 'center', lineHeight: 20 },
  statusApproved: {},
  statusRejected: {},
  statusPending: {},
  feedbackBox: {
    backgroundColor: '#fef3c7',
    borderWidth: 1,
    borderColor: '#fde68a',
    borderRadius: 10,
    padding: 12,
    marginTop: 16,
    width: '100%',
  },
  feedbackLabel: { fontSize: 10, fontWeight: '800', color: '#92400e', letterSpacing: 1, marginBottom: 4 },
  feedbackText: { fontSize: 13, color: '#78350f' },
  retryBtn: {
    marginTop: 20,
    backgroundColor: '#1A237E',
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 24,
  },
  retryBtnText: { color: '#fff', fontWeight: '800', fontSize: 12, letterSpacing: 1 },
});

const rm = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    padding: 16,
  },
  modalContainer: {
    backgroundColor: '#fff',
    borderRadius: 16,
    overflow: 'hidden',
    maxHeight: '90%',
  },
  header: {
    backgroundColor: '#1A237E',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  headerIconBox: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    padding: 8,
    borderRadius: 8,
    marginRight: 12,
  },
  headerTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '800',
  },
  headerSub: {
    color: '#cbd5e1',
    fontSize: 11,
    marginTop: 2,
  },
  closeBtn: {
    padding: 4,
  },
  body: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748b',
    letterSpacing: 1,
    marginBottom: 10,
    marginTop: 10,
  },
  typeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  typeCard: {
    width: '48%',
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  typeCardSelected: {
    backgroundColor: '#fef2f2',
    borderColor: '#fca5a5',
  },
  typeIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  typeTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1e293b',
    marginLeft: 6,
  },
  typeTitleSelected: {
    color: '#dc2626',
  },
  typeSub: {
    fontSize: 10,
    color: '#64748b',
    lineHeight: 14,
  },
  typeSubSelected: {
    color: '#991b1b',
  },
  input: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 12,
    fontSize: 14,
    color: '#1e293b',
    backgroundColor: '#fff',
    marginBottom: 10,
  },
  textArea: {
    height: 100,
  },
  uploadZone: {
    borderWidth: 2,
    borderColor: '#e2e8f0',
    borderStyle: 'dashed',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    marginBottom: 10,
  },
  uploadText: {
    fontSize: 13,
    color: '#475569',
    marginTop: 8,
    fontWeight: '500',
  },
  uploadLink: {
    color: '#dc2626',
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  uploadSub: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 4,
  },
  uploadTextSuccess: {
    fontSize: 13,
    color: '#16a34a',
    marginTop: 8,
    fontWeight: '700',
  },
  footer: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    padding: 16,
    justifyContent: 'space-between',
    backgroundColor: '#fff',
  },
  btnCancel: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 8,
    padding: 14,
    alignItems: 'center',
    marginRight: 10,
  },
  btnCancelText: {
    color: '#475569',
    fontWeight: '700',
    fontSize: 14,
  },
  btnSubmit: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#dc2626',
    borderRadius: 8,
    padding: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnSubmitText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },
});
