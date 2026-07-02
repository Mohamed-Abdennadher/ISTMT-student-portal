import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform, NativeModules } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import NotificationsPanel from './NotificationsPanel';

export function GlobalHeader({ onRefresh }) {
  const [notifVisible, setNotifVisible] = useState(false);

  return (
    <>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.logoCircle}>
            <Ionicons name="shield-checkmark" size={26} color="#fff" />
          </View>
          <View>
            <Text style={styles.logoTitle}>ISTMT</Text>
            <Text style={styles.logoSubtitle}>ESPACE ÉTUDIANT</Text>
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {onRefresh && (
            <TouchableOpacity 
              style={styles.notifBtn} 
              onPress={onRefresh}
            >
              <Ionicons name="refresh" size={22} color="#1A237E" />
            </TouchableOpacity>
          )}
          <TouchableOpacity style={styles.notifBtn} onPress={() => setNotifVisible(true)}>
            <Ionicons name="notifications-outline" size={22} color="#1A237E" />
          </TouchableOpacity>
        </View>
      </View>
      <NotificationsPanel visible={notifVisible} onClose={() => setNotifVisible(false)} />
    </>
  );
}

export function SectionTitle({ badge, title, icon }) {
  return (
    <View style={styles.sectionHeader}>
      <View style={styles.sectionBadge}>
        <Text style={styles.sectionBadgeText}>{badge}</Text>
      </View>
      <View style={styles.sectionTitleRow}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {icon && <Ionicons name={icon} size={28} color="#D32F2F" style={{ opacity: 0.3 }} />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 56 : 24,
    paddingBottom: 12,
    backgroundColor: '#F8F9FA',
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
  sectionHeader: {
    marginBottom: 20,
    paddingTop: 8,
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
});
