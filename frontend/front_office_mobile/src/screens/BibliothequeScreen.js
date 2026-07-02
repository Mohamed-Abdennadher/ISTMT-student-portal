import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../services/api';
import { GlobalHeader, SectionTitle } from '../components/PageHeader';

export default function BibliothequeScreen() {
  const [library, setLibrary] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadLibrary();
  }, []);

  const loadLibrary = async () => {
    setLoading(true);
    try {
      // The backend returns { courses: [...], library: [...] }
      const data = await api.academic.getCourses();
      setLibrary(data.library || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#1A237E" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* ── Sticky Header ── */}
      <GlobalHeader onRefresh={loadLibrary} />

      {library.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="library-outline" size={64} color="#cbd5e1" />
          <Text style={styles.emptyText}>Aucun livre disponible pour votre spécialité.</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <SectionTitle badge="RESSOURCES PÉDAGOGIQUES" title="Bibliothèque & Archives" icon="library" />

          {library.map((book, i) => (
            <View key={i} style={styles.bookCard}>
              <View style={styles.bookIconWrapper}>
                <Ionicons name="book" size={28} color="#92400e" />
              </View>
              <View style={styles.bookInfo}>
                <Text style={styles.bookTitle}>{book.titre}</Text>
                <Text style={styles.bookAuthor}>{book.auteur} • {book.annee}</Text>
                <View style={[
                  styles.statusBadge, 
                  book.disponibilite === 'Disponible' ? styles.statusAvailable : styles.statusUnavailable
                ]}>
                  <Text style={[
                    styles.statusText,
                    book.disponibilite === 'Disponible' ? styles.statusTextAvailable : styles.statusTextUnavailable
                  ]}>
                    {book.disponibilite}
                  </Text>
                </View>
              </View>
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scrollContent: { padding: 16, paddingBottom: 40 },
  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  emptyText: { fontSize: 14, color: '#94a3b8', fontWeight: '600' },
  pageTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#1A237E',
    marginBottom: 4,
    letterSpacing: 1,
  },
  pageSubtitle: {
    fontSize: 13,
    color: '#64748b',
    marginBottom: 20,
    lineHeight: 20,
  },
  bookCard: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  bookIconWrapper: {
    width: 60,
    height: 80,
    backgroundColor: '#fef3c7',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
    borderWidth: 1,
    borderColor: '#fde68a',
  },
  bookInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  bookTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#1e293b',
    marginBottom: 4,
  },
  bookAuthor: {
    fontSize: 12,
    color: '#64748b',
    marginBottom: 8,
  },
  statusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  statusAvailable: { backgroundColor: '#f0fdf4', borderColor: '#bbf7d0' },
  statusUnavailable: { backgroundColor: '#fef2f2', borderColor: '#fecaca' },
  statusText: { fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  statusTextAvailable: { color: '#16a34a' },
  statusTextUnavailable: { color: '#dc2626' },
});
