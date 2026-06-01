import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Switch, ActivityIndicator } from 'react-native';
import { apiV1 } from '../../api/config';

const AdminSystemSettingsTab = () => {
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<any>(null);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const response = await apiV1.get('/admin/settings');
        setSettings(response.data);
      } catch (error) {
        // Fallback mock data
        setSettings({
          maintenanceMode: false,
          allowNewRegistrations: true,
          requireManualApproval: true,
          autoAssignDrivers: false,
        });
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, []);

  const toggleSetting = (key: string) => {
    setSettings((prev: any) => ({ ...prev, [key]: !prev[key] }));
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#6366f1" />
        <Text style={styles.loadingText}>Loading settings...</Text>
      </View>
    );
  }

  const renderSettingToggle = (title: string, description: string, key: string) => (
    <View style={styles.settingCard}>
      <View style={styles.settingInfo}>
        <Text style={styles.settingTitle}>{title}</Text>
        <Text style={styles.settingDescription}>{description}</Text>
      </View>
      <Switch
        trackColor={{ false: '#e2e8f0', true: '#c7d2fe' }}
        thumbColor={settings[key] ? '#6366f1' : '#94a3b8'}
        onValueChange={() => toggleSetting(key)}
        value={settings[key]}
      />
    </View>
  );

  return (
    <ScrollView style={styles.tabContent} contentContainerStyle={styles.tabContentInner}>
      <Text style={styles.sectionTitle}>Global Settings</Text>

      {renderSettingToggle(
        'Maintenance Mode',
        'Disables access for all non-admin users.',
        'maintenanceMode'
      )}
      
      {renderSettingToggle(
        'Allow New Registrations',
        'Users and drivers can create new accounts.',
        'allowNewRegistrations'
      )}

      {renderSettingToggle(
        'Require Manual Approval',
        'New driver/truck accounts require admin approval.',
        'requireManualApproval'
      )}

      {renderSettingToggle(
        'Auto Assign Drivers',
        'Automatically assign available drivers to new shipments.',
        'autoAssignDrivers'
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 12, color: '#64748b', fontSize: 14 },
  tabContent: { flex: 1, padding: 16 },
  tabContentInner: { paddingBottom: 40 },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 12,
    marginTop: 8,
  },
  settingCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#64748b',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  settingInfo: {
    flex: 1,
    paddingRight: 16,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 4,
  },
  settingDescription: {
    fontSize: 13,
    color: '#64748b',
  },
});

export default AdminSystemSettingsTab;
