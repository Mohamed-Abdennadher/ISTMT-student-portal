import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  ScrollView,
  TextInput,
  Animated,
  ActivityIndicator,
  Platform,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../services/api';

const CATEGORIES = [
  { key: 'all', label: 'Tous' },
  { key: 'EXAMENS', label: 'Examens' },
  { key: 'SCOLARITE', label: 'Scolarité' },
  { key: 'PFE', label: 'PFE' },
  { key: 'STAGES', label: 'Stages' },
  { key: 'DIVERS', label: 'Divers' },
];

const CATEGORY_COLORS = {
  EXAMENS: { bg: '#dbeafe', text: '#1e40af', border: '#93c5fd' },
  SCOLARITE: { bg: '#f3e8ff', text: '#7c3aed', border: '#c4b5fd' },
  PFE: { bg: '#e0e7ff', text: '#4338ca', border: '#a5b4fc' },
  STAGES: { bg: '#fef3c7', text: '#92400e', border: '#fcd34d' },
  DIVERS: { bg: '#fce7f3', text: '#be185d', border: '#f9a8d4' },
};

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  const day = d.getDate();
  const months = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'];
  return `${day} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

export default function NotificationsPanel({ visible, onClose }) {
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('all');
  const [searchText, setSearchText] = useState('');
  const [expandedId, setExpandedId] = useState(null);
  const slideAnim = useRef(new Animated.Value(Dimensions.get('window').width)).current;

  useEffect(() => {
    if (visible) {
      fetchAnnouncements();
      Animated.spring(slideAnim, {
        toValue: 0,
        useNativeDriver: true,
        tension: 65,
        friction: 11,
      }).start();
    } else {
      slideAnim.setValue(Dimensions.get('window').width);
    }
  }, [visible]);

  const fetchAnnouncements = async () => {
    setLoading(true);
    try {
      const data = await api.announcements.getAll();
      setAnnouncements(data || []);
    } catch (e) {
      console.error('Fetch announcements error:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    Animated.timing(slideAnim, {
      toValue: Dimensions.get('window').width,
      duration: 250,
      useNativeDriver: true,
    }).start(() => onClose());
  };

  // Normalize: strip accents + uppercase for reliable matching
  const normalize = (str) => (str || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();

  const filtered = announcements.filter(a => {
    const matchesCat = activeFilter === 'all' || normalize(a.categorie) === normalize(activeFilter);
    const matchesSearch = !searchText || 
      (a.titre || '').toLowerCase().includes(searchText.toLowerCase()) ||
      (a.contenu || '').toLowerCase().includes(searchText.toLowerCase());
    return matchesCat && matchesSearch;
  });

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={handleClose}>
      <View style={s.overlay}>
        <Animated.View style={[s.panel, { transform: [{ translateX: slideAnim }] }]}>
          
          {/* ── Header ── */}
          <View style={s.header}>
            <View style={s.headerLeft}>
              <View style={s.headerIcon}>
                <Ionicons name="megaphone" size={22} color="#dc2626" />
              </View>
              <View>
                <Text style={s.headerTitle}>Annonces & Actualités</Text>
                <Text style={s.headerSub}>Administration de l'ISTMT Tunis</Text>
              </View>
            </View>
            <View style={s.headerRight}>
              <TouchableOpacity style={s.headerBtn} onPress={fetchAnnouncements}>
                <Ionicons name="refresh" size={20} color="#64748b" />
              </TouchableOpacity>
              <TouchableOpacity style={s.headerBtn} onPress={handleClose}>
                <Ionicons name="close" size={22} color="#64748b" />
              </TouchableOpacity>
            </View>
          </View>

          {/* ── Search Bar ── */}
          <View style={s.searchContainer}>
            <Ionicons name="search" size={18} color="#94a3b8" style={s.searchIcon} />
            <TextInput
              style={s.searchInput}
              placeholder="Rechercher une annonce..."
              placeholderTextColor="#94a3b8"
              value={searchText}
              onChangeText={setSearchText}
            />
          </View>

          {/* ── Filter Pills ── */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.filtersScroll} contentContainerStyle={s.filtersContent}>
            {CATEGORIES.map(cat => {
              const isActive = activeFilter === cat.key;
              return (
                <TouchableOpacity
                  key={cat.key}
                  style={[s.filterPill, isActive && s.filterPillActive]}
                  onPress={() => setActiveFilter(cat.key)}
                >
                  <Text style={[s.filterText, isActive && s.filterTextActive]}>{cat.label}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* ── Count Row ── */}
          <View style={s.countRow}>
            <Text style={s.countText}>{filtered.length} annonce(s) trouvée(s)</Text>
            <TouchableOpacity>
              <Text style={s.markReadText}>✓✓ Tout marquer lu</Text>
            </TouchableOpacity>
          </View>

          {/* ── Announcements List ── */}
          {loading ? (
            <View style={s.loadingContainer}>
              <ActivityIndicator size="large" color="#dc2626" />
            </View>
          ) : filtered.length === 0 ? (
            <View style={s.emptyContainer}>
              <Ionicons name="megaphone-outline" size={48} color="#cbd5e1" />
              <Text style={s.emptyText}>Aucune annonce disponible</Text>
            </View>
          ) : (
            <ScrollView style={s.list} contentContainerStyle={s.listContent} showsVerticalScrollIndicator={false}>
              {filtered.map(item => {
                const catKey = (item.categorie || 'DIVERS').toUpperCase();
                const colors = CATEGORY_COLORS[catKey] || CATEGORY_COLORS.DIVERS;
                const isExpanded = expandedId === item.id;

                return (
                  <View key={item.id} style={s.card}>
                    {/* Badges row */}
                    <View style={s.cardTopRow}>
                      <View style={s.badgesRow}>
                        <View style={[s.catBadge, { backgroundColor: colors.bg }]}>
                          <Text style={[s.catBadgeText, { color: colors.text }]}>
                            {catKey}
                          </Text>
                        </View>
                        {item.urgent && (
                          <View style={s.urgentBadge}>
                            <Text style={s.urgentIcon}>⚡</Text>
                            <Text style={s.urgentText}>URGENT</Text>
                          </View>
                        )}
                        <View style={s.unreadDot} />
                      </View>
                      <View style={s.cardMeta}>
                        <Text style={s.cardDate}>{formatDate(item.published_at)}</Text>
                        <TouchableOpacity style={s.bookmarkBtn}>
                          <Ionicons name="bookmark-outline" size={18} color="#94a3b8" />
                        </TouchableOpacity>
                      </View>
                    </View>

                    {/* Title + Expand */}
                    <TouchableOpacity 
                      style={s.cardTitleRow} 
                      onPress={() => setExpandedId(isExpanded ? null : item.id)}
                      activeOpacity={0.7}
                    >
                      <Text style={s.cardTitle}>{item.titre}</Text>
                      <Ionicons 
                        name={isExpanded ? "chevron-up" : "chevron-down"} 
                        size={20} 
                        color="#94a3b8" 
                      />
                    </TouchableOpacity>

                    {/* Content (expanded) */}
                    {isExpanded && (
                      <Text style={s.cardContent}>{item.contenu}</Text>
                    )}

                    {/* Preview (collapsed) */}
                    {!isExpanded && item.contenu && (
                      <Text style={s.cardPreview} numberOfLines={2}>{item.contenu}</Text>
                    )}
                  </View>
                );
              })}
              <View style={{ height: 40 }} />
            </ScrollView>
          )}
        </Animated.View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.3)',
  },
  panel: {
    flex: 1,
    backgroundColor: '#f8fafc',
    paddingTop: Platform.OS === 'ios' ? 56 : 32,
  },
  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  headerIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#fef2f2',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#1e293b',
  },
  headerSub: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  // Search
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 14,
    marginBottom: 14,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    height: 44,
    fontSize: 14,
    color: '#1e293b',
  },
  // Filters
  filtersScroll: {
    maxHeight: 44,
    marginBottom: 12,
  },
  filtersContent: {
    paddingHorizontal: 20,
    gap: 8,
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 20,
    height: 30,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  filterPillActive: {
    backgroundColor: '#dc2626',
    borderColor: '#dc2626',
  },
  filterText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  filterTextActive: {
    color: '#fff',
    fontWeight: '700',
  },
  // Count Row
  countRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 14,
    marginTop: 4,
  },
  countText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  markReadText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2563eb',
  },
  // List
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: 80,
  },
  emptyText: {
    fontSize: 14,
    color: '#94a3b8',
    marginTop: 12,
    fontWeight: '600',
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 20,
  },
  // Card
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  badgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  catBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  catBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  urgentBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fef2f2',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 3,
  },
  urgentIcon: {
    fontSize: 10,
  },
  urgentText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#dc2626',
    letterSpacing: 0.5,
  },
  unreadDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#dc2626',
  },
  cardMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 0,
  },
  cardDate: {
    fontSize: 11,
    color: '#94a3b8',
    fontWeight: '600',
  },
  bookmarkBtn: {
    padding: 2,
  },
  cardTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#1e293b',
    flex: 1,
    lineHeight: 21,
    marginRight: 8,
  },
  cardContent: {
    fontSize: 13,
    color: '#475569',
    lineHeight: 20,
    marginTop: 10,
  },
  cardPreview: {
    fontSize: 13,
    color: '#94a3b8',
    lineHeight: 19,
    marginTop: 8,
  },
});
