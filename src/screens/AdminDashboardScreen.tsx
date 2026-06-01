import React, { useState } from 'react';
import AppHeader from '../components/AppHeader';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView
} from 'react-native';

import AdminMetricsTab from './admin/AdminMetricsTab';
import AdminUsersTab from './admin/AdminUsersTab';
import AdminApprovalsTab from './admin/AdminApprovalsTab';
import AdminSystemSettingsTab from './admin/AdminSystemSettingsTab';
import AdminFleetTab from './admin/AdminFleetTab';
import AdminTrackTab from './admin/AdminTrackTab';
import AdminPairingsTab from './admin/AdminPairingsTab';
import AdminProfileTab from './admin/AdminProfileTab';
import AdminRateManagementTab from './admin/AdminRateManagementTab';
import AdminAuditLogsTab from './admin/AdminAuditLogsTab';
import AdminSupportTicketsTab from './admin/AdminSupportTicketsTab';
import AdminVersionControlTab from './admin/AdminVersionControlTab';

const AdminDashboardScreen = () => {
  const [activeTab, setActiveTab] = useState('metrics');

  const tabs = [
    { key: 'metrics', label: 'Metrics', icon: '📊' },
    { key: 'profile', label: 'My Admin Profile', icon: '👤' },
    { key: 'users', label: 'Users Manager', icon: '👥' },
    { key: 'fleet', label: 'Fleet Registry', icon: '🚚' },
    { key: 'trucks', label: 'Approvals', icon: '🛡️' },
    { key: 'track', label: 'Track Shipments', icon: '📦' },
    { key: 'pairings', label: 'Consolidation', icon: '🔗' },
    { key: 'rates', label: 'Rate Management', icon: '💵' },
    { key: 'logs', label: 'Audit Logs', icon: '📋' },
    { key: 'support', label: 'Support Tickets', icon: '🎧' },
    { key: 'versions', label: 'Version Control', icon: '🔀' },
  ];

  const renderTab = (tab: { key: string; label: string; icon: string }) => {
    const isActive = activeTab === tab.key;
    return (
      <TouchableOpacity
        key={tab.key}
        style={[styles.tabButton, isActive && styles.tabButtonActive]}
        onPress={() => setActiveTab(tab.key)}
      >
        <Text style={[styles.tabIcon, isActive && styles.tabIconActive]}>{tab.icon}</Text>
        <Text style={[styles.tabText, isActive && styles.tabTextActive]}>{tab.label}</Text>
      </TouchableOpacity>
    );
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'metrics': return <AdminMetricsTab />;
      case 'profile': return <AdminProfileTab />;
      case 'users': return <AdminUsersTab />;
      case 'fleet': return <AdminFleetTab />;
      case 'trucks': return <AdminApprovalsTab />;
      case 'track': return <AdminTrackTab />;
      case 'pairings': return <AdminPairingsTab />;
      case 'rates': return <AdminRateManagementTab />;
      case 'logs': return <AdminAuditLogsTab />;
      case 'support': return <AdminSupportTicketsTab />;
      case 'versions': return <AdminVersionControlTab />;
      default:
        return (
          <View style={styles.centerContainer}>
            <Text style={styles.loadingText}>Section in development.</Text>
          </View>
        );
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader onMenuPress={(key) => setActiveTab(key)} />
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Platform Operations Board</Text>
          <Text style={styles.headerSubtitle}>Suspend profiles, verify haulage documents, and consolidated route assignments</Text>
        </View>

        {/* Tabs */}
        <View style={styles.tabsWrapper}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabsContainer}>
            {tabs.map(renderTab)}
          </ScrollView>
        </View>

        {/* Content */}
        {renderContent()}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  container: {
    flex: 1,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    color: '#64748b',
    fontSize: 14,
  },
  header: {
    padding: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(226, 232, 240, 0.8)',
    elevation: 0,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 13,
    color: '#64748b',
    lineHeight: 18,
  },
  tabsWrapper: {
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  tabsContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  tabButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: '#f8fafc',
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  tabButtonActive: {
    backgroundColor: '#eef2ff',
    borderColor: '#c7d2fe',
  },
  tabIcon: {
    fontSize: 14,
    marginRight: 6,
    opacity: 0.7,
  },
  tabIconActive: {
    opacity: 1,
  },
  tabText: {
    fontSize: 14,
    color: '#64748b',
    fontWeight: '500',
  },
  tabTextActive: {
    color: '#4f46e5',
    fontWeight: '600',
  },
});

export default AdminDashboardScreen;
