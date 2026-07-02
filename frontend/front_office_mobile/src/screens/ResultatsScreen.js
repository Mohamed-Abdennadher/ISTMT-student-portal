import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../services/api';
import { GlobalHeader, SectionTitle } from '../components/PageHeader';

export default function ResultatsScreen() {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadResults();
  }, []);

  const loadResults = async () => {
    try {
      const data = await api.academic.getResults();
      setResults(data);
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

  // Group results by semester
  const semesters = {};
  results.forEach(r => {
    const key = `Semestre ${r.semester}`;
    if (!semesters[key]) semesters[key] = [];
    semesters[key].push(r);
  });

  const calculateAverage = (items) => {
    if (!items.length) return 0;
    const totalWeighted = items.reduce((sum, r) => sum + (r.final_grade || 0) * (r.coef || 1), 0);
    const totalCoef = items.reduce((sum, r) => sum + (r.coef || 1), 0);
    return totalCoef > 0 ? (totalWeighted / totalCoef).toFixed(2) : 0;
  };

  const totalCredits = (items) => items.reduce((sum, r) => sum + (r.credits || 0), 0);

  return (
    <View style={styles.container}>
      <GlobalHeader onRefresh={loadResults} />
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <SectionTitle badge="ÉVALUATIONS & NOTES" title="Résultats & Bulletins" icon="trophy" />
        
        {Object.keys(semesters).length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="school-outline" size={48} color="#cbd5e1" />
          <Text style={styles.emptyText}>Aucun résultat disponible</Text>
        </View>
      ) : (
        Object.entries(semesters).map(([sem, items]) => {
          const avg = calculateAverage(items);
          const credits = totalCredits(items);
          const passed = parseFloat(avg) >= 10;

          return (
            <View key={sem} style={styles.semesterCard}>
              {/* Semester Header */}
              <View style={styles.semHeader}>
                <View>
                  <Text style={styles.semTitle}>{sem}</Text>
                  <Text style={styles.semYear}>{items[0]?.year || ''}</Text>
                </View>
                <View style={[styles.validationBadge, passed ? styles.badgePass : styles.badgeFail]}>
                  <Ionicons
                    name={passed ? 'checkmark-circle' : 'close-circle'}
                    size={14}
                    color={passed ? '#16a34a' : '#dc2626'}
                  />
                  <Text style={[styles.validationText, passed ? styles.textPass : styles.textFail]}>
                    {passed ? 'Admis' : 'Refusé'}
                  </Text>
                </View>
              </View>

              {/* Stats Row */}
              <View style={styles.statsRow}>
                <View style={styles.statBox}>
                  <Text style={styles.statValue}>{avg}</Text>
                  <Text style={styles.statLabel}>MOYENNE</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statBox}>
                  <Text style={styles.statValue}>{credits}</Text>
                  <Text style={styles.statLabel}>CRÉDITS</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statBox}>
                  <Text style={styles.statValue}>{items.length}</Text>
                  <Text style={styles.statLabel}>MODULES</Text>
                </View>
              </View>

              {/* Modules List */}
              {items.map((r, i) => (
                <View key={i} style={styles.moduleRow}>
                  <View style={styles.moduleInfo}>
                    <Text style={styles.moduleName}>{r.subjectName}</Text>
                    <Text style={styles.moduleCode}>{r.subjectCode} • Coef {r.coef}</Text>
                  </View>
                  <View style={styles.gradeArea}>
                    {r.ds != null && (
                      <View style={styles.gradeItem}>
                        <Text style={styles.gradeLabel}>DS</Text>
                        <Text style={styles.gradeValue}>{r.ds?.toFixed(1)}</Text>
                      </View>
                    )}
                    {r.tp != null && (
                      <View style={styles.gradeItem}>
                        <Text style={styles.gradeLabel}>TP</Text>
                        <Text style={styles.gradeValue}>{r.tp?.toFixed(1)}</Text>
                      </View>
                    )}
                    {r.exam != null && (
                      <View style={styles.gradeItem}>
                        <Text style={styles.gradeLabel}>EX</Text>
                        <Text style={styles.gradeValue}>{r.exam?.toFixed(1)}</Text>
                      </View>
                    )}
                    <View style={[styles.finalGrade, r.passed ? styles.finalPass : styles.finalFail]}>
                      <Text style={[styles.finalGradeText, r.passed ? styles.finalTextPass : styles.finalTextFail]}>
                        {r.final_grade?.toFixed(2)}
                      </Text>
                    </View>
                  </View>
                </View>
              ))}
            </View>
          );
        })
      )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  scrollContent: { padding: 16, paddingBottom: 40 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyState: { alignItems: 'center', paddingVertical: 60, gap: 12 },
  emptyText: { fontSize: 14, color: '#94a3b8', fontWeight: '600' },
  semesterCard: {
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  semHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  semTitle: { fontSize: 16, fontWeight: '900', color: '#1A237E' },
  semYear: { fontSize: 11, color: '#94a3b8', marginTop: 2 },
  validationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  badgePass: { backgroundColor: '#f0fdf4', borderColor: '#bbf7d0' },
  badgeFail: { backgroundColor: '#fef2f2', borderColor: '#fecaca' },
  validationText: { fontSize: 11, fontWeight: '800' },
  textPass: { color: '#16a34a' },
  textFail: { color: '#dc2626' },
  statsRow: {
    flexDirection: 'row',
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  statBox: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: 18, fontWeight: '900', color: '#1e293b' },
  statLabel: { fontSize: 8, fontWeight: '800', color: '#94a3b8', letterSpacing: 2, marginTop: 2 },
  statDivider: { width: 1, backgroundColor: '#e2e8f0' },
  moduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  moduleInfo: { flex: 1 },
  moduleName: { fontSize: 13, fontWeight: '700', color: '#1e293b' },
  moduleCode: { fontSize: 10, color: '#94a3b8', marginTop: 2 },
  gradeArea: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  gradeItem: { alignItems: 'center' },
  gradeLabel: { fontSize: 8, fontWeight: '800', color: '#94a3b8', letterSpacing: 1 },
  gradeValue: { fontSize: 12, fontWeight: '700', color: '#475569' },
  finalGrade: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    marginLeft: 4,
  },
  finalPass: { backgroundColor: '#f0fdf4' },
  finalFail: { backgroundColor: '#fef2f2' },
  finalGradeText: { fontSize: 14, fontWeight: '900' },
  finalTextPass: { color: '#16a34a' },
  finalTextFail: { color: '#dc2626' },
});
