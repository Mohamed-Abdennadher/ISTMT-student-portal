import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
  SafeAreaView,
  Modal,
  TextInput
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { api } from '../services/api';
import { GlobalHeader, SectionTitle } from '../components/PageHeader';

const DAYS_ORDER = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
const TYPE_COLORS = {
  TP: { bg: '#fee2e2', text: '#dc2626', border: '#fca5a5' }, // Red
  TD: { bg: '#fef3c7', text: '#d97706', border: '#fcd34d' }, // Yellow
  Cours: { bg: '#dbeafe', text: '#2563eb', border: '#bfdbfe' }, // Blue
};

export default function SuiviAcademiqueScreen() {
  const [activeTab, setActiveTab] = useState('emploi');
  const [schedule, setSchedule] = useState([]);
  const [absences, setAbsences] = useState([]);
  const [courses, setCourses] = useState({ courses: [], library: [] });
  const [loading, setLoading] = useState(true);

  // Modal states
  const [justifModalVisible, setJustifModalVisible] = useState(false);
  const [justifDate, setJustifDate] = useState('');
  const [justifMotif, setJustifMotif] = useState('');
  const [justifFile, setJustifFile] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const loadData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'emploi') {
        const data = await api.academic.getSchedule();
        setSchedule(data);
      } else if (activeTab === 'absences') {
        const data = await api.academic.getAbsences();
        setAbsences(data);
      } else if (activeTab === 'cours') {
        const data = await api.academic.getCourses();
        setCourses(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handlePickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: '*/*' });
      if (!result.canceled && result.assets?.length > 0) {
        setJustifFile(result.assets[0]);
      }
    } catch (e) {
      console.error('Doc picker error', e);
    }
  };

  const submitJustification = async () => {
    if (!justifMotif || !justifFile) {
      Alert.alert('Erreur', 'Veuillez remplir le motif et sélectionner un document.');
      return;
    }

    const targets = absences.filter(a => a.date === justifDate && (a.status === 'non_justifie' || !a.status));
    if (targets.length === 0) {
      Alert.alert('Information', 'Toutes les absences pour cette date sont déjà justifiées.');
      return;
    }

    setIsSubmitting(true);
    try {
      for (const abs of targets) {
        await api.academic.justifyAbsence(abs.id, justifMotif, justifFile.uri, justifFile.name);
      }
      Alert.alert('Succès', 'Votre justificatif a été soumis.');
      setJustifModalVisible(false);
      setJustifDate('');
      setJustifMotif('');
      setJustifFile(null);
      loadData();
    } catch (e) {
      Alert.alert('Erreur', 'Impossible de soumettre le justificatif');
    } finally {
      setIsSubmitting(false);
    }
  };

  const groupedSchedule = DAYS_ORDER.reduce((acc, day) => {
    const items = schedule.filter(s => s.day === day);
    if (items.length > 0) acc[day] = items;
    return acc;
  }, {});

  // Group absences by date
  const absencesByDate = absences.reduce((acc, abs) => {
    if (!acc[abs.date]) acc[abs.date] = [];
    acc[abs.date].push(abs);
    return acc;
  }, {});

  const sortedAbsenceDates = Object.keys(absencesByDate).sort((a, b) => new Date(b) - new Date(a));

  const tabs = [
    { key: 'emploi', label: 'Emploi', icon: 'calendar-outline' },
    { key: 'absences', label: 'Absences', icon: 'alert-circle-outline' },
    { key: 'cours', label: 'Cours', icon: 'book-outline' },
  ];

  return (
    <View style={styles.container}>
      {/* ── Sticky Header ── */}
      <GlobalHeader onRefresh={loadData} />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* ── Scrollable Section Title & Tabs ── */}
        <SectionTitle badge="PORTAIL ACADÉMIQUE" title="Suivi Académique" icon="school" />

        {/* Tab Pills */}
        <View style={styles.tabRow}>
          {tabs.map(t => (
            <TouchableOpacity
              key={t.key}
              style={[styles.tabPill, activeTab === t.key && styles.tabPillActive]}
              onPress={() => setActiveTab(t.key)}
            >
              <Ionicons
                name={t.icon}
                size={18}
                color={activeTab === t.key ? '#fff' : '#64748b'}
              />
              <Text style={[styles.tabLabel, activeTab === t.key && styles.tabLabelActive]}>
                {t.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {loading ? (
          <View style={[styles.center, { marginTop: 40 }]}>
            <ActivityIndicator size="large" color="#dc2626" />
          </View>
        ) : (
          <>
          {/* Schedule Tab */}
          {activeTab === 'emploi' && (
            schedule.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="calendar-outline" size={48} color="#cbd5e1" />
                <Text style={styles.emptyText}>Aucun emploi du temps disponible</Text>
              </View>
            ) : (
              Object.entries(groupedSchedule).map(([day, items]) => (
                <View key={day} style={styles.daySection}>
                  <Text style={styles.dayTitle}>{day.toUpperCase()}</Text>
                  {items.map((item, i) => {
                    const typeStyle = TYPE_COLORS[item.type] || TYPE_COLORS.Cours;
                    return (
                      <View key={i} style={styles.scheduleCard}>
                        <View style={styles.scheduleTimeContainer}>
                          <View style={styles.clockIconContainer}>
                             <Ionicons name="time-outline" size={14} color="#64748b" />
                          </View>
                          <Text style={styles.timeText}>{item.timeStart} - {item.timeEnd}</Text>
                        </View>
                        <View style={styles.scheduleBody}>
                          <View style={styles.scheduleBodyHeader}>
                             <View style={[styles.typeBadge, { backgroundColor: typeStyle.bg, borderColor: typeStyle.border }]}>
                               <Text style={[styles.typeText, { color: typeStyle.text }]}>{item.type}</Text>
                             </View>
                             <MaterialCommunityIcons name="waveform" size={20} color="#cbd5e1" />
                          </View>
                          <Text style={styles.subjectName}>{item.subjectName}</Text>
                          <View style={styles.scheduleDetailsRow}>
                            <View style={styles.scheduleDetail}>
                              <Ionicons name="person-outline" size={12} color="#64748b" />
                              <Text style={styles.detailText}>{item.teacher}</Text>
                            </View>
                            <View style={styles.scheduleDetail}>
                              <Ionicons name="location-outline" size={12} color="#64748b" />
                              <Text style={styles.detailText}>{item.room}</Text>
                            </View>
                          </View>
                        </View>
                      </View>
                    );
                  })}
                </View>
              ))
            )
          )}

          {/* Absences Tab */}
          {activeTab === 'absences' && (
            <View>
              <Text style={[styles.sectionHeader, { marginBottom: 16 }]}>HISTORIQUE DES ABSENCES</Text>

              {sortedAbsenceDates.length === 0 ? (
                <View style={styles.emptyState}>
                  <Ionicons name="checkmark-circle-outline" size={48} color="#16a34a" />
                  <Text style={styles.emptyText}>Aucune absence enregistrée</Text>
                </View>
              ) : (
                sortedAbsenceDates.map((date, i) => {
                  const absList = absencesByDate[date];
                  const hasUnjustified = absList.some(a => a.status === 'non_justifie' || !a.status);
                  
                  return (
                    <View key={i} style={styles.courseGroupCard}>
                      <View style={[styles.courseGroupHeader, { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }]}>
                        <View style={{ flex: 1, marginRight: 10 }}>
                          <Text style={styles.courseGroupTitle}>{new Date(date).toLocaleDateString('fr-FR')}</Text>
                          <Text style={styles.courseGroupMetaText}>{absList.length} absence{absList.length > 1 ? 's' : ''}</Text>
                        </View>
                        <TouchableOpacity 
                          style={[styles.justifierGlobalBtn, !hasUnjustified && { backgroundColor: '#94a3b8' }]} 
                          onPress={() => { 
                            if (!hasUnjustified) {
                              Alert.alert('Information', 'Toutes les absences pour cette date sont déjà justifiées.');
                              return;
                            }
                            setJustifDate(date); 
                            setJustifModalVisible(true); 
                          }}
                        >
                          <Ionicons name="document-text-outline" size={16} color="#fff" />
                          <Text style={styles.justifierGlobalBtnText}>Justifier</Text>
                        </TouchableOpacity>
                      </View>
                      <View style={styles.courseGroupContent}>
                        {absList.map((abs, j) => {
                          // Determine display based on two-level status
                          const isSubmitted = abs.status === 'justifie';
                          let badgeLabel, badgeBg, badgeColor, iconName, iconColor, iconBg;

                          if (!isSubmitted) {
                            // Student has NOT submitted a justificatif
                            badgeLabel = 'Non justifié';
                            badgeBg = '#fef2f2';
                            badgeColor = '#dc2626';
                            iconName = 'alert-circle';
                            iconColor = '#dc2626';
                            iconBg = '#fee2e2';
                          } else if (abs.justifStatut === 'accepte') {
                            badgeLabel = 'Accepté';
                            badgeBg = '#dcfce7';
                            badgeColor = '#166534';
                            iconName = 'checkmark-circle';
                            iconColor = '#16a34a';
                            iconBg = '#dcfce7';
                          } else if (abs.justifStatut === 'refuse') {
                            badgeLabel = 'Refusé';
                            badgeBg = '#fef2f2';
                            badgeColor = '#dc2626';
                            iconName = 'close-circle';
                            iconColor = '#dc2626';
                            iconBg = '#fee2e2';
                          } else {
                            // en_attente (default for submitted)
                            badgeLabel = 'En attente';
                            badgeBg = '#fef3c7';
                            badgeColor = '#b45309';
                            iconName = 'time-outline';
                            iconColor = '#d97706';
                            iconBg = '#fef3c7';
                          }

                          return (
                            <View key={j} style={styles.courseDocumentRow}>
                              <View style={styles.courseDocumentLeft}>
                                <View style={[styles.documentIconBox, { backgroundColor: iconBg }]}>
                                  <Ionicons name={iconName} size={16} color={iconColor} />
                                </View>
                                <View>
                                  <Text style={styles.documentTitle}>{abs.subjectName}</Text>
                                  <Text style={styles.documentType}>{abs.type || 'Séance'}</Text>
                                </View>
                              </View>
                              <View style={[styles.statusBadge, { backgroundColor: badgeBg }]}>
                                <Text style={[styles.statusBadgeText, { color: badgeColor }]}>
                                  {badgeLabel}
                                </Text>
                              </View>
                            </View>
                          );
                        })}
                      </View>
                    </View>
                  );
                })
              )}
            </View>
          )}

          {/* Courses Tab */}
          {activeTab === 'cours' && (
            <>
              {(!courses.courses || courses.courses.length === 0) ? (
                <View style={styles.emptyState}>
                  <Ionicons name="book-outline" size={48} color="#cbd5e1" />
                  <Text style={styles.emptyText}>Aucun cours disponible</Text>
                </View>
              ) : (
                courses.courses.map((subject, idx) => (
                  <View key={idx} style={styles.courseGroupCard}>
                    <View style={styles.courseGroupHeader}>
                       <Text style={styles.courseGroupTitle}>{subject.nom || subject.title || 'Matière'}</Text>
                       <View style={styles.courseGroupMetaRow}>
                         <Text style={styles.courseGroupMetaText}>Fondamentale</Text>
                         <Text style={styles.courseGroupMetaDot}>•</Text>
                         <Text style={styles.courseGroupMetaText}>Coef: {subject.coefficient || 1}</Text>
                       </View>
                    </View>
                    
                    <View style={styles.courseGroupContent}>
                       <Text style={styles.courseDocumentsTitle}>SUPPORTS & DOCUMENTS</Text>
                       {(!subject.ressources || subject.ressources.length === 0) ? (
                          <Text style={styles.emptyDetailText}>Aucun document pour cette matière</Text>
                       ) : (
                          subject.ressources.map((res, ridx) => (
                             <View key={ridx} style={styles.courseDocumentRow}>
                                <View style={styles.courseDocumentLeft}>
                                   <View style={styles.documentIconBox}>
                                      <Ionicons name="document-text" size={16} color="#dc2626" />
                                   </View>
                                   <View>
                                     <Text style={styles.documentTitle}>{res.titre}</Text>
                                     <Text style={styles.documentType}>{res.type_ressource || 'PDF'} • {res.fichier_url ? '1.2 MB' : 'Lien'}</Text>
                                   </View>
                                </View>
                                <TouchableOpacity style={styles.downloadBtn} onPress={() => Alert.alert('Téléchargement', 'Téléchargement de ' + res.titre)}>
                                   <Ionicons name="download-outline" size={18} color="#64748b" />
                                </TouchableOpacity>
                             </View>
                          ))
                       )}
                    </View>
                  </View>
                ))
              )}
            </>
          )}
        </>
      )}
      </ScrollView>

      {/* Justification Modal */}
      <Modal visible={justifModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Justifier une absence</Text>
              <TouchableOpacity onPress={() => setJustifModalVisible(false)}>
                <Ionicons name="close" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>
            
            <Text style={styles.inputLabel}>Date de l'absence</Text>
            <Text style={{ fontSize: 16, fontWeight: '700', color: '#1A237E', marginBottom: 12 }}>
              {justifDate ? new Date(justifDate).toLocaleDateString('fr-FR') : ''}
            </Text>
            
            <Text style={styles.inputLabel}>Motif</Text>
            <TextInput
              style={[styles.textInput, styles.textArea]}
              placeholder="Ex: Certificat médical"
              value={justifMotif}
              onChangeText={setJustifMotif}
              multiline
            />
            
            <Text style={styles.inputLabel}>Document (PDF, JPG, etc.)</Text>
            <TouchableOpacity style={styles.filePickerBtn} onPress={handlePickDocument}>
              <Ionicons name="cloud-upload-outline" size={24} color="#1A237E" />
              <Text style={styles.filePickerText}>
                {justifFile ? justifFile.name : "Sélectionner un fichier"}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.submitBtn, isSubmitting && styles.submitBtnDisabled]}
              onPress={submitJustification}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.submitBtnText}>Soumettre</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scrollContent: { padding: 16, paddingBottom: 40 },
  
  // Header Styles
  headerContainer: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 20,
    backgroundColor: '#f8fafc',
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  headerSubtitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748b',
    letterSpacing: 1,
  },
  headerBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#e0e7ff',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    marginBottom: 8,
  },
  headerBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#4f46e5',
    letterSpacing: 0.5,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: '#0f172a',
    letterSpacing: -0.5,
  },

  // Tabs
  tabRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 16,
    backgroundColor: '#f8fafc',
  },
  tabPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  tabPillActive: {
    backgroundColor: '#dc2626',
    borderColor: '#dc2626',
    shadowColor: '#dc2626',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  tabLabel: { fontSize: 13, fontWeight: '700', color: '#64748b' },
  tabLabelActive: { color: '#fff' },
  
  emptyState: { alignItems: 'center', paddingVertical: 60, gap: 12 },
  emptyText: { fontSize: 14, color: '#94a3b8', fontWeight: '600' },
  
  // Schedule
  daySection: { marginBottom: 24 },
  dayTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#64748b',
    letterSpacing: 1.5,
    marginBottom: 12,
    paddingLeft: 4,
  },
  scheduleCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 2,
  },
  scheduleTimeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  clockIconContainer: {
    backgroundColor: '#f1f5f9',
    padding: 4,
    borderRadius: 6,
  },
  timeText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
  },
  scheduleBody: {},
  scheduleBodyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  typeBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
  },
  typeText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  subjectName: { fontSize: 16, fontWeight: '800', color: '#0f172a', marginBottom: 12 },
  scheduleDetailsRow: { flexDirection: 'row', gap: 16 },
  scheduleDetail: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  detailText: { fontSize: 12, color: '#64748b', fontWeight: '500' },

  // Absences
  absencesHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionHeader: {
    fontSize: 12,
    fontWeight: '800',
    color: '#94a3b8',
    letterSpacing: 1,
  },
  justifierGlobalBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#dc2626',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 6,
  },
  justifierGlobalBtnText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  absenceSummaryCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  absenceSummaryLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  absenceIconContainer: {
    backgroundColor: '#fee2e2',
    padding: 8,
    borderRadius: 8,
  },
  absenceSubjectText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0f172a',
  },
  absenceCountBadge: {
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 16,
  },
  absenceCountText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
  },
  emptyStateBox: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderStyle: 'dashed',
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    gap: 8,
  },
  emptyStateBoxText: {
    fontSize: 13,
    color: '#94a3b8',
    fontWeight: '500',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusBadgeApproved: { backgroundColor: '#dcfce7' },
  statusBadgePending: { backgroundColor: '#fef3c7' },
  statusBadgeText: { fontSize: 10, fontWeight: '700' },
  statusBadgeTextApproved: { color: '#166534' },
  statusBadgeTextPending: { color: '#b45309' },

  // Courses
  courseGroupCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    overflow: 'hidden',
  },
  courseGroupHeader: {
    padding: 16,
    backgroundColor: '#f8fafc',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  courseGroupTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0f172a',
    marginBottom: 4,
  },
  courseGroupMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  courseGroupMetaText: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '500',
  },
  courseGroupMetaDot: {
    color: '#cbd5e1',
    fontSize: 12,
  },
  courseGroupContent: {
    padding: 16,
  },
  courseDocumentsTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#94a3b8',
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  emptyDetailText: {
    fontSize: 13,
    color: '#94a3b8',
    fontStyle: 'italic',
  },
  courseDocumentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  courseDocumentLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  documentIconBox: {
    backgroundColor: '#fee2e2',
    padding: 8,
    borderRadius: 8,
  },
  documentTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 2,
  },
  documentType: {
    fontSize: 11,
    color: '#64748b',
    fontWeight: '500',
  },
  downloadBtn: {
    padding: 8,
  },
  
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1A237E',
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
    marginBottom: 8,
    marginTop: 12,
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: '#1e293b',
    backgroundColor: '#f8fafc',
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  filePickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: '#1A237E',
    borderStyle: 'dashed',
    borderRadius: 8,
    padding: 16,
    justifyContent: 'center',
    backgroundColor: '#eef2ff',
    marginTop: 4,
  },
  filePickerText: {
    color: '#1A237E',
    fontWeight: '600',
    fontSize: 14,
  },
  submitBtn: {
    backgroundColor: '#1A237E',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    marginTop: 24,
  },
  submitBtnDisabled: {
    backgroundColor: '#94a3b8',
  },
  submitBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
});
