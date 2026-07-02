import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { GlobalHeader, SectionTitle } from '../components/PageHeader';
import { api } from '../services/api';

export default function ProfilScreen() {
  const { user, student, registrationStatus, logout } = useAuth();
  const [cardData, setCardData] = useState(null);

  const fetchCard = async () => {
    try {
      const data = await api.student.getCard();
      setCardData(data);
    } catch (error) {
      console.log('No card found or error fetching card');
    }
  };

  useEffect(() => {
    fetchCard();
  }, []);

  const handleLogout = () => {
    Alert.alert(
      'Déconnexion',
      'Êtes-vous sûr de vouloir vous déconnecter ?',
      [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Déconnexion', style: 'destructive', onPress: logout },
      ]
    );
  };

  const fullName = student ? `${student.prenom} ${student.nom}` : 'Étudiant';

  return (
    <View style={styles.container}>
      <GlobalHeader onRefresh={fetchCard} />
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <SectionTitle badge="MON COMPTE" title="Profil Étudiant" icon="person-circle" />

      {/* Student Card */}
      <View style={styles.cardOuter}>
        <LinearGradient
          colors={['#1A237E', '#283593']}
          style={styles.cardFront}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          {/* Header */}
          <View style={styles.cardHeader}>
            <View style={styles.cardLogoBadge}>
              <Ionicons name="pulse" size={20} color="#fff" />
            </View>
            <View>
              <Text style={styles.cardInstitution}>ISTMT</Text>
              <Text style={styles.cardUni}>Université de Tunis El Manar</Text>
            </View>
          </View>

          {/* Avatar & Name */}
          <View style={styles.avatarSection}>
            <View style={styles.avatar}>
              <Ionicons name="person" size={36} color="#1A237E" />
            </View>
            <View>
              <Text style={styles.cardName}>{fullName}</Text>
              <Text style={styles.cardMatricule}>Matricule: {user?.matricule || '—'}</Text>
            </View>
          </View>

          {/* Details */}
          <View style={styles.cardDetails}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>CIN</Text>
              <Text style={styles.detailValue}>{student?.cin || '—'}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Email</Text>
              <Text style={styles.detailValue}>{student?.email || '—'}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Niveau d'études</Text>
              <Text style={styles.detailValue}>{student?.niveau_etudes || '—'}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Spécialité</Text>
              <Text style={styles.detailValue}>{student?.specialite?.nom || '—'}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Groupe</Text>
              <Text style={styles.detailValue}>{student?.groupe?.nom || '—'}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Statut</Text>
              <View style={[
                styles.statusPill,
                registrationStatus === 'approve' && styles.statusApproved,
                registrationStatus === 'en_attente' && styles.statusPending,
                registrationStatus === 'rejete' && styles.statusRejected,
              ]}>
                <Text style={styles.statusText}>
                  {registrationStatus === 'approve' ? 'Validé' :
                   registrationStatus === 'en_attente' ? 'En attente' :
                   registrationStatus === 'rejete' ? 'Refusé' : 'Non inscrit'}
                </Text>
              </View>
            </View>
          </View>

          {/* QR & Barcode area */}
          <View style={styles.codeArea}>
            <View style={styles.qrPlaceholder}>
              {cardData?.qr_code_data ? (
                <Ionicons name="qr-code" size={40} color="#fff" />
              ) : (
                <Ionicons name="qr-code-outline" size={40} color="rgba(255,255,255,0.5)" />
              )}
            </View>
            <View style={styles.barcodePlaceholder}>
              <Text style={{ color: '#fff', fontSize: 16, tracking: 2 }}>
                {cardData?.barcode || '••••••••••••••••'}
              </Text>
            </View>
          </View>

          {/* Validation seal */}
          <View style={styles.sealRow}>
            <View style={styles.sealDot} />
            <Text style={styles.sealText}>
              CARTE ÉTUDIANTE NUMÉRIQUE • {cardData?.annee_universitaire || '2025/2026'}
            </Text>
            <View style={styles.sealDot} />
          </View>
        </LinearGradient>
      </View>

      {/* Profile Actions */}
      <View style={styles.actionsCard}>
        <TouchableOpacity style={[styles.actionItem, styles.logoutItem]} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={20} color="#dc2626" />
          <Text style={styles.logoutText}>Se déconnecter</Text>
          <Ionicons name="chevron-forward" size={18} color="#fca5a5" />
        </TouchableOpacity>
      </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  scrollContent: { padding: 16, paddingBottom: 40 },
  cardOuter: {
    borderRadius: 20,
    overflow: 'hidden',
    elevation: 8,
    shadowColor: '#1A237E',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    marginBottom: 20,
  },
  cardFront: {
    padding: 20,
    borderRadius: 20,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 20,
  },
  cardLogoBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  cardInstitution: {
    fontSize: 14,
    fontWeight: '900',
    color: '#fff',
    letterSpacing: 3,
  },
  cardUni: { fontSize: 9, color: 'rgba(255,255,255,0.6)', fontWeight: '600' },
  avatarSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 16,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 14,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  cardName: { fontSize: 18, fontWeight: '900', color: '#fff' },
  cardMatricule: { fontSize: 11, color: 'rgba(255,255,255,0.6)', marginTop: 2, fontWeight: '600' },
  cardDetails: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  detailLabel: { fontSize: 10, fontWeight: '800', color: 'rgba(255,255,255,0.5)', letterSpacing: 1 },
  detailValue: { fontSize: 12, fontWeight: '700', color: '#fff' },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  statusApproved: { backgroundColor: 'rgba(22,163,74,0.3)' },
  statusPending: { backgroundColor: 'rgba(245,158,11,0.3)' },
  statusRejected: { backgroundColor: 'rgba(220,38,38,0.3)' },
  statusText: { fontSize: 10, fontWeight: '800', color: '#fff', letterSpacing: 1 },
  codeArea: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  qrPlaceholder: {
    width: 56,
    height: 56,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  barcodePlaceholder: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    height: 40,
  },
  barLine: {
    height: '100%',
    backgroundColor: 'rgba(255,255,255,0.5)',
  },
  sealRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  sealDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#D32F2F',
  },
  sealText: {
    fontSize: 7,
    fontWeight: '800',
    color: 'rgba(255,255,255,0.4)',
    letterSpacing: 3,
  },
  actionsCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    overflow: 'hidden',
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  actionText: { flex: 1, fontSize: 14, fontWeight: '600', color: '#1e293b' },
  logoutItem: { borderBottomWidth: 0 },
  logoutText: { flex: 1, fontSize: 14, fontWeight: '700', color: '#dc2626' },
});
