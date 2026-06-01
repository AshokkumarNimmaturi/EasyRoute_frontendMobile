import React, { useState } from 'react';
import AppHeader from '../components/AppHeader';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Switch,
  Alert
} from 'react-native';
import { apiV1 } from '../api/config';

import DriverOverviewTab from './driver/DriverOverviewTab';
import DriverVehicleTab from './driver/DriverVehicleTab';
import DriverJobsTab from './driver/DriverJobsTab';
import DriverEarningsTab from './driver/DriverEarningsTab';
import DriverSupportTab from './driver/DriverSupportTab';
import DriverProfileTab from './driver/DriverProfileTab';

const DriverDashboardScreen = () => {
  const [activeTab, setActiveTab] = useState('Overview');
  const [myVehicle, setMyVehicle] = React.useState<any>(null);

  React.useEffect(() => {
    fetchMyVehicle();
  }, []);

  const fetchMyVehicle = async () => {
    try {
      const response = await apiV1.get('/trucks/mine');
      if (response.data.data && response.data.data.length > 0) {
        setMyVehicle(response.data.data[0]);
      } else {
        setMyVehicle(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching my vehicle:', error);
    }
  };

  const handleToggleDuty = async (newValue: boolean) => {
    if (!myVehicle || !myVehicle.id) return;
    const previousState = myVehicle.isAvailable ?? myVehicle.available;
    try {
      setMyVehicle({ ...myVehicle, isAvailable: newValue, available: newValue });
      const response = await apiV1.put(`/trucks/${myVehicle.id}/availability`);
      if (response.data && response.data.data) {
        setMyVehicle(response.data.data);
      }
    } catch (error) {
      setMyVehicle({ ...myVehicle, isAvailable: previousState, available: previousState });
      Alert.alert('Error', 'Failed to change duty status');
    }
  };

  const tabs = [
    { key: 'Overview', label: 'Overview', icon: '📊' },
    { key: 'My Vehicle', label: 'My Vehicle', icon: '🚚' },
    { key: 'Active Jobs', label: 'Active Jobs', icon: '📦' },
    { key: 'Earnings', label: 'Earnings', icon: '💰' },
    { key: 'Support', label: 'Support', icon: '🎧' },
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
      case 'Overview': return <DriverOverviewTab />;
      case 'My Vehicle': return <DriverVehicleTab />;
      case 'Active Jobs': return <DriverJobsTab />;
      case 'Earnings': return <DriverEarningsTab />;
      case 'Support': return <DriverSupportTab />;
      case 'Profile': return <DriverProfileTab />;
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
      {/* We can map the drawer menu items to the tabs using onMenuPress if needed */}
      <AppHeader 
        menuItems={[
          { title: 'Dashboard', key: 'Overview', icon: '📊' },
          { title: 'My Profile', key: 'Profile', icon: '👤' },
          { title: 'Support Helpdesk', key: 'Support', icon: '🎧' },
        ]}
        onMenuPress={(key) => setActiveTab(key)} 
      />
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>Transporter Dashboard 🚛</Text>
            <Text style={styles.headerSubtitle}>Welcome back! Manage your routes & vehicle.</Text>
          </View>
          {myVehicle?.id && (
            <View style={{ alignItems: 'center' }}>
              <Text style={{ fontSize: 10, fontWeight: '700', color: (myVehicle.isAvailable ?? myVehicle.available) ? '#4f46e5' : '#94a3b8', marginBottom: 4 }}>
                {(myVehicle.isAvailable ?? myVehicle.available) ? 'ON DUTY' : 'OFF DUTY'}
              </Text>
              <Switch
                value={myVehicle.isAvailable ?? myVehicle.available}
                onValueChange={handleToggleDuty}
                trackColor={{ false: '#cbd5e1', true: 'rgba(79, 70, 229, 0.2)' }}
                thumbColor={(myVehicle.isAvailable ?? myVehicle.available) ? '#4f46e5' : '#f1f5f9'}
              />
            </View>
          )}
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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

export default DriverDashboardScreen;
