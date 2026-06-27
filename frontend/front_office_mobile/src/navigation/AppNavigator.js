import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { NavigationContainer } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';

import LoginScreen from '../screens/LoginScreen';
import InscriptionScreen from '../screens/InscriptionScreen';
import SuiviAcademiqueScreen from '../screens/SuiviAcademiqueScreen';
import ResultatsScreen from '../screens/ResultatsScreen';
import BibliothequeScreen from '../screens/BibliothequeScreen';
import ProfilScreen from '../screens/ProfilScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function LockedTab({ navigation }) {
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F8F9FA', padding: 30 }}>
      <Ionicons name="lock-closed" size={48} color="#cbd5e1" />
      <Text style={{ fontSize: 16, fontWeight: '800', color: '#94a3b8', marginTop: 12, textAlign: 'center' }}>
        Fonctionnalité verrouillée
      </Text>
      <Text style={{ fontSize: 13, color: '#cbd5e1', marginTop: 6, textAlign: 'center' }}>
        Complétez votre inscription pour accéder à cette section.
      </Text>
    </View>
  );
}

import { View, Text } from 'react-native';

function MainTabs() {
  const { registrationStatus } = useAuth();
  const isApproved = ['approved', 'APPROVED', 'approuve', 'valide'].includes(registrationStatus);

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;
          if (route.name === 'Admin') iconName = focused ? 'shield-checkmark' : 'shield-checkmark-outline';
          else if (route.name === 'Academic') iconName = focused ? 'school' : 'school-outline';
          else if (route.name === 'Results') iconName = focused ? 'trophy' : 'trophy-outline';
          else if (route.name === 'Library') iconName = focused ? 'library' : 'library-outline';
          else if (route.name === 'Profile') iconName = focused ? 'person-circle' : 'person-circle-outline';
          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#D32F2F',
        tabBarInactiveTintColor: '#94a3b8',
        tabBarStyle: {
          backgroundColor: '#fff',
          borderTopWidth: 1,
          borderTopColor: '#e2e8f0',
          paddingTop: 4,
          paddingBottom: 6,
          height: 60,
          elevation: 8,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.06,
          shadowRadius: 8,
        },
        tabBarLabelStyle: {
          fontSize: 9,
          fontWeight: '800',
          letterSpacing: 1,
        },
        headerShown: false,
      })}
    >
      <Tab.Screen
        name="Admin"
        component={InscriptionScreen}
        options={{
          title: 'Admin',
          headerShown: false,
        }}
      />
      <Tab.Screen
        name="Academic"
        component={isApproved ? SuiviAcademiqueScreen : LockedTab}
        options={{
          title: 'Academic',
          headerTitle: 'ISTMT • Suivi Académique',
          tabBarBadge: !isApproved ? '🔒' : undefined,
        }}
      />
      <Tab.Screen
        name="Results"
        component={isApproved ? ResultatsScreen : LockedTab}
        options={{
          title: 'Results',
          headerTitle: 'ISTMT • Résultats',
          tabBarBadge: !isApproved ? '🔒' : undefined,
        }}
      />
      <Tab.Screen
        name="Library"
        component={isApproved ? BibliothequeScreen : LockedTab}
        options={{
          title: 'Library',
          headerTitle: 'ISTMT • Bibliothèque',
          tabBarBadge: !isApproved ? '🔒' : undefined,
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfilScreen}
        options={{
          title: 'Profile',
          headerTitle: 'ISTMT • Profil',
        }}
      />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#1A237E' }}>
        <Ionicons name="pulse" size={48} color="#fff" />
        <Text style={{ color: '#fff', marginTop: 12, fontWeight: '800', letterSpacing: 2 }}>ISTMT</Text>
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {isAuthenticated ? (
          <Stack.Screen name="Main" component={MainTabs} />
        ) : (
          <Stack.Screen name="Login" component={LoginScreen} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
