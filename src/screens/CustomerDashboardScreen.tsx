import React, { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, TouchableOpacity, SafeAreaView } from 'react-native';
import AppHeader from '../components/AppHeader';
import { apiV1 } from '../api/config';
import { styles } from './customer/CustomerStyles';

import CustomerBookTab from './customer/CustomerBookTab';
import CustomerTrackTab from './customer/CustomerTrackTab';
import CustomerHistoryTab from './customer/CustomerHistoryTab';
import CustomerSupportTab from './customer/CustomerSupportTab';

export const CustomerDashboardScreen = () => {
  const [shipments, setShipments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState(1);

  const TABS = ['Book Shipment', 'Track Packages', 'History', 'Contact Support'];

  const customerMenuItems = [
    { title: 'Dashboard', key: 'dashboard', icon: '📊' },
    { title: 'My Profile', key: 'profile', icon: '👤' },
    { title: 'Payment Methods', key: 'payments', icon: '💳' },
    { title: 'Settings', key: 'settings', icon: '⚙️' },
    { title: 'Support', key: 'support', icon: '🎧' },
  ];

  useEffect(() => {
    fetchShipments();
  }, []);

  const fetchShipments = async () => {
    try {
      const response = await apiV1.get('/shipments');
      setShipments(response.data.data || []);
    } catch (error) {
      console.error('Failed to fetch shipments', error);
    } finally {
      setLoading(false);
    }
  };

  const totalBookings = shipments.length;
  const activeShipments = shipments.filter(s => ['PENDING','ASSIGNED','PICKED','IN_TRANSIT'].includes(s.status)).length;
  const deliveredCount = shipments.filter(s => s.status === 'DELIVERED').length;
  const totalSpent = shipments.reduce((acc, s) => acc + (parseFloat(s.estimatedCost || '0')), 0);

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader menuItems={customerMenuItems} />
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Welcome back! 👋</Text>
          <Text style={styles.headerSubtitle}>Manage your deliveries and track packages.</Text>
        </View>

        <View style={styles.statsContainer}>
          <View style={[styles.statCard, { borderColor: '#E0E7FF', backgroundColor: 'rgba(224, 231, 255, 0.4)' }]}>
            <Text style={[styles.statValue, { color: '#4F46E5' }]}>{loading ? '—' : totalBookings}</Text>
            <Text style={styles.statLabel}>Bookings</Text>
          </View>
          <View style={[styles.statCard, { borderColor: '#DBEAFE', backgroundColor: 'rgba(219, 234, 254, 0.4)' }]}>
            <Text style={[styles.statValue, { color: '#2563EB' }]}>{loading ? '—' : activeShipments}</Text>
            <Text style={styles.statLabel}>Active</Text>
          </View>
          <View style={[styles.statCard, { borderColor: '#D1FAE5', backgroundColor: 'rgba(209, 250, 229, 0.4)' }]}>
            <Text style={[styles.statValue, { color: '#059669' }]}>{loading ? '—' : deliveredCount}</Text>
            <Text style={styles.statLabel}>Delivered</Text>
          </View>
          <View style={[styles.statCard, { borderColor: '#FCE7F3', backgroundColor: 'rgba(252, 231, 243, 0.4)' }]}>
            <Text style={[styles.statValue, { color: '#DB2777' }]}>{loading ? '—' : `₹${totalSpent}`}</Text>
            <Text style={styles.statLabel}>Spent</Text>
          </View>
        </View>

        <View style={styles.tabsContainer}>
          {TABS.map((tab, idx) => (
            <TouchableOpacity 
              key={idx} 
              style={[styles.tabButton, activeTab === idx && styles.tabButtonActive]}
              onPress={() => setActiveTab(idx)}
            >
              <Text style={[styles.tabText, activeTab === idx && styles.tabTextActive]}>{tab}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {loading ? (
          <ActivityIndicator size="large" color="#4F46E5" style={{ marginTop: 40 }} />
        ) : (
          <View style={{ flex: 1 }}>
            {activeTab === 0 && <CustomerBookTab fetchShipments={fetchShipments} setActiveTab={setActiveTab} />}
            {activeTab === 1 && <CustomerTrackTab shipments={shipments} fetchShipments={fetchShipments} />}
            {activeTab === 2 && <CustomerHistoryTab shipments={shipments} />}
            {activeTab === 3 && <CustomerSupportTab />}
          </View>
        )}
      </View>
    </SafeAreaView>
  );
};
