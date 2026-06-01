import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, FlatList, StyleSheet, TouchableOpacity, ActivityIndicator, ScrollView, SafeAreaView, Alert, Switch } from 'react-native';
import AppHeader from '../components/AppHeader';
import MyRateCardWidget from '../components/MyRateCardWidget';
import { apiV1 } from '../api/config';
import { FontAwesome5 } from '@expo/vector-icons';
import { Picker } from '@react-native-picker/picker';
import { STATES, CITIES_BY_STATE, LOCATIONS_BY_CITY } from '../utils/locations';
import DriverProfileTab from './driver/DriverProfileTab';
import PickupVehicleTab from './pickup/PickupVehicleTab';

const PICKUP_GREEN = '#10b981';
const PICKUP_GREEN_GLOW = 'rgba(16, 185, 129, 0.12)';
const PICKUP_GREEN_BORDER = 'rgba(16, 185, 129, 0.25)';

const TABS = ['Active Jobs', 'My Vehicle', 'Earnings Overview', 'Contact Support'];

const FAQ_ITEMS = [
  { q: 'How does the payout system work?', a: 'You earn ₹150 fixed per completed delivery job. Payouts are processed every Friday for all jobs marked DELIVERED during that week. Funds are credited directly to your registered bank account within 2 business days. You can view your payout history in the Earnings Overview tab.' },
  { q: 'How do I confirm the warehouse handover?', a: 'Once a job is ASSIGNED to you, visit the warehouse, collect the shipment, and click "Confirm Warehouse Pickup" in the Active Jobs tab. This updates the status to PICKED, notifying the driver that the parcel is ready for collection.' },
  { q: "What should I do if the driver doesn't arrive?", a: 'If the assigned driver doesn\'t arrive within 2 hours of the scheduled pickup time, please contact our support team immediately via the Contact Support tab. Raise a ticket with Category: Driver Issue and include the Job ID.' }
];

export default function PickupDashboardScreen() {
  const [activeTab, setActiveTab] = useState(0);
  const [shipments, setShipments] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // My Vehicle state
  const [myVehicle, setMyVehicle] = useState<any>(null);
  const [loadingVehicle, setLoadingVehicle] = useState<boolean>(true);
  const [regNum, setRegNum] = useState<string>('');
  const [capacity, setCapacity] = useState<string>('');
  
  const [selectedState, setSelectedState] = useState('');
  const [selectedCity, setSelectedCity] = useState('');
  const [selectedLocation, setSelectedLocation] = useState('');

  // Support State
  const [supportCategory, setSupportCategory] = useState('');
  const [supportSubject, setSupportSubject] = useState('');
  const [supportMessage, setSupportMessage] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  // Dynamic Data
  const [rateData, setRateData] = useState<any>(null);

  useEffect(() => {
    fetchShipments();
    fetchMyVehicle();
    fetchMyRate();
  }, []);

  const fetchMyRate = async () => {
    try {
      const response = await apiV1.get('/rates/my-rate');
      if (response.data) {
        setRateData(response.data);
      }
    } catch (error) {
      console.error('Error fetching rate card:', error);
    }
  };

  const fetchShipments = async () => {
    try {
      setLoading(true);
      const response = await apiV1.get('/shipments');
      const data = response.data.data || [];
      setShipments(data);
    } catch (error) {
      console.error('Error fetching shipments:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchMyVehicle = async () => {
    try {
      setLoadingVehicle(true);
      const response = await apiV1.get('/trucks/mine');
      if (response.data.data && response.data.data.length > 0) {
        setMyVehicle(response.data.data[0]);
      } else {
        setMyVehicle(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching my vehicle:', error);
    } finally {
      setLoadingVehicle(false);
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
      console.error('Error toggling duty:', error);
      setMyVehicle({ ...myVehicle, isAvailable: previousState, available: previousState });
      Alert.alert('Error', 'Failed to change duty status');
    }
  };

  const handleRegisterVehicle = async () => {
    if (!selectedState || !selectedCity || !selectedLocation) {
      Alert.alert('Error', 'Please select a complete operating location.');
      return;
    }
    const fullLocation = `${selectedLocation}, ${selectedCity}, ${selectedState}`;
    try {
      await apiV1.post('/trucks/register', { 
        registrationNumber: regNum, 
        capacityKg: Number(capacity) || 0,
        location: fullLocation 
      });
      Alert.alert('Success', 'Vehicle Registered!');
      fetchMyVehicle();
    } catch (error) {
      Alert.alert('Error', 'Registration failed');
    }
  };

  const handleUpdateStatus = async (id: string, currentStatus: string) => {
    let nextStatus = '';
    if (currentStatus === 'ASSIGNED') nextStatus = 'PICKED';
    else if (currentStatus === 'PICKED') nextStatus = 'IN_TRANSIT';
    else if (currentStatus === 'IN_TRANSIT') nextStatus = 'DELIVERED';
    else return;

    try {
      await apiV1.put(`/shipments/${id}/status`, { status: nextStatus });
      fetchShipments();
    } catch (error) {
      console.error('Error updating status:', error);
    }
  };

  const handleSupportSubmit = async () => {
    if (!supportCategory || !supportSubject || !supportMessage) {
      Alert.alert('Error', 'Please fill all support fields.');
      return;
    }
    try {
      await apiV1.post('/tickets', {
        category: supportCategory.toUpperCase(),
        subject: supportSubject,
        description: supportMessage
      });
      Alert.alert('Support Ticket Created', `Your ticket has been submitted successfully.`);
      setSupportCategory('');
      setSupportSubject('');
      setSupportMessage('');
    } catch (error) {
      Alert.alert('Error', 'Failed to submit ticket');
    }
  };

  const renderStatCard = (icon: string, label: string, value: string | number) => (
    <View style={styles.statCard}>
      <View style={styles.statIconContainer}>
        <FontAwesome5 name={icon} size={20} color={PICKUP_GREEN} />
      </View>
      <View>
        <Text style={styles.statValue}>{value}</Text>
        <Text style={styles.statLabel}>{label}</Text>
      </View>
    </View>
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'DELIVERED': return '#00e664';
      case 'IN_TRANSIT': return '#00e6b4';
      case 'PICKED': return '#e650ff';
      case 'ASSIGNED': return PICKUP_GREEN;
      case 'CANCELLED': return '#ef4444';
      default: return '#cbd5e1';
    }
  };

  const renderJobCard = ({ item }: { item: any }) => {
    const origin = item.pickupCity || item.origin || 'Origin';
    const dest = item.dropCity || item.destination || 'Destination';
    const statusColor = getStatusColor(item.status);

    let actionLabel = null;
    let nextStatusColor = null;
    if (item.status === 'ASSIGNED') {
      actionLabel = 'Confirm Warehouse Pickup';
      nextStatusColor = PICKUP_GREEN;
    } else if (item.status === 'PICKED') {
      actionLabel = 'Complete Driver Handover';
      nextStatusColor = '#f59e0b';
    }

    return (
      <View style={[styles.jobCard, { borderLeftColor: statusColor }]}>
        <View style={styles.jobHeader}>
          <Text style={styles.jobId}>#{item.id?.substring(0, 8).toUpperCase()}</Text>
          <View style={[styles.badge, { backgroundColor: `${statusColor}15` }]}>
            <Text style={[styles.badgeText, { color: statusColor }]}>{item.status}</Text>
          </View>
        </View>
        
        <View style={styles.routeContainer}>
          <Text style={styles.cityText}>{origin}</Text>
          <FontAwesome5 name="arrow-right" size={14} color={PICKUP_GREEN} style={{ marginHorizontal: 8 }} />
          <Text style={styles.cityText}>{dest}</Text>
        </View>

        <View style={styles.customerInfo}>
          <FontAwesome5 name="user" size={12} color={PICKUP_GREEN} style={{ marginRight: 6 }} />
          <Text style={styles.customerText}>{item.customerName || 'Customer'}</Text>
          <FontAwesome5 name="phone" size={12} color="#64748b" style={{ marginLeft: 'auto', marginRight: 6 }} />
          <Text style={styles.phoneText}>{item.customerPhone || '—'}</Text>
        </View>

        <View style={styles.jobFooter}>
          <Text style={styles.weightText}>Weight: {item.totalWeightKg || '--'} kg</Text>
          <Text style={styles.payoutText}>₹{rateData?.fixedFee || 0}</Text>
        </View>

        {actionLabel && (
          <TouchableOpacity 
            style={[styles.actionButton, { backgroundColor: nextStatusColor }]}
            onPress={() => handleUpdateStatus(item.id, item.status)}
          >
            <Text style={styles.actionButtonText}>{actionLabel}</Text>
          </TouchableOpacity>
        )}
        {item.status === 'IN_TRANSIT' && (
          <View style={[styles.actionButton, { backgroundColor: '#e2e8f0' }]}>
            <Text style={[styles.actionButtonText, { color: '#64748b' }]}>Handed Over ✓</Text>
          </View>
        )}
        {item.status === 'DELIVERED' && (
          <View style={styles.completedTextContainer}>
            <FontAwesome5 name="check-circle" size={14} color="#00e664" style={{ marginRight: 6 }} />
            <Text style={styles.completedText}>✓ Completed</Text>
          </View>
        )}
      </View>
    );
  };

  const totalJobs = shipments.length;
  const completedJobs = shipments.filter(s => s.status === 'DELIVERED').length;
  const inProgressJobs = shipments.filter(s => ['ASSIGNED', 'PICKED', 'IN_TRANSIT'].includes(s.status)).length;
  
  const payoutPerJob = rateData?.fixedFee || 0; // Use dynamic rate card fixed fee

  // Calculate earnings for the last 7 days
  const calculateChartData = () => {
    const data = [0, 0, 0, 0, 0, 0, 0];
    const now = new Date();
    now.setHours(0, 0, 0, 0); // start of today

    shipments.forEach(s => {
      if (s.status === 'DELIVERED' && (s.updatedAt || s.createdAt)) {
        const d = new Date(s.updatedAt || s.createdAt);
        d.setHours(0, 0, 0, 0);
        // Note: difference can be negative if future, but we only care about past 7 days
        const diffTime = now.getTime() - d.getTime();
        const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
        if (diffDays >= 0 && diffDays < 7) {
          // diffDays 0 is today (index 6), diffDays 6 is 6 days ago (index 0)
          const index = 6 - diffDays;
          if (index >= 0 && index < 7) {
            data[index] += payoutPerJob;
          }
        }
      }
    });
    return data;
  };

  const chartData = calculateChartData();
  const todayEarnings = chartData[6] || 0;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f8fafc' }}>
      <AppHeader
        menuItems={[
          { title: 'Active Jobs', key: '0', icon: '📦' },
          { title: 'My Vehicle', key: '1', icon: '🏍️' },
          { title: 'Earnings Overview', key: '2', icon: '💰' },
          { title: 'Contact Support', key: '3', icon: '🎧' },
          { title: 'My Profile', key: '4', icon: '👤' },
        ]}
        onMenuPress={(key) => setActiveTab(parseInt(key, 10))}
      />
      <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
        
        <View style={styles.header}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
            <View style={styles.headerIconBox}>
              <FontAwesome5 name="box" size={18} color="#fff" />
            </View>
            <Text style={styles.headerTitle}>Pickup Partner</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            {myVehicle?.id && (
              <View style={{ alignItems: 'center' }}>
                <Text style={{ fontSize: 10, fontWeight: '700', color: (myVehicle.isAvailable ?? myVehicle.available) ? PICKUP_GREEN : '#94a3b8', marginBottom: 4 }}>
                  {(myVehicle.isAvailable ?? myVehicle.available) ? 'ON DUTY' : 'OFF DUTY'}
                </Text>
                <Switch
                  value={myVehicle.isAvailable ?? myVehicle.available}
                  onValueChange={handleToggleDuty}
                  trackColor={{ false: '#cbd5e1', true: 'rgba(34, 197, 94, 0.2)' }}
                  thumbColor={(myVehicle.isAvailable ?? myVehicle.available) ? PICKUP_GREEN : '#f1f5f9'}
                />
              </View>
            )}
            <View style={styles.earningsBadge}>
              <Text style={styles.earningsLabel}>TODAY'S EARNINGS</Text>
              <Text style={styles.earningsValue}>₹{todayEarnings}</Text>
            </View>
          </View>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.statsContainer}>
          {renderStatCard('box', 'Total Jobs', totalJobs)}
          {renderStatCard('check-circle', 'Completed', completedJobs)}
          {renderStatCard('location-arrow', 'In Progress', inProgressJobs)}
          {renderStatCard('wallet', "Today's Earnings", `₹${todayEarnings}`)}
        </ScrollView>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabsContainer}>
          {TABS.map((tab, i) => (
            <TouchableOpacity key={i} style={[styles.tabButton, activeTab === i && styles.activeTabButton]} onPress={() => setActiveTab(i)}>
              <Text style={[styles.tabText, activeTab === i && styles.activeTabText]}>{tab}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {activeTab === 0 && (
          <View style={styles.tabContent}>
            <MyRateCardWidget roleColor={PICKUP_GREEN} roleBg={PICKUP_GREEN_GLOW} rateData={rateData} />
            {loading ? (
              <ActivityIndicator size="large" color={PICKUP_GREEN} style={{ marginTop: 40 }} />
            ) : shipments.length === 0 ? (
              <View style={styles.emptyState}>
                <FontAwesome5 name="box-open" size={40} color="#cbd5e1" style={{ marginBottom: 12 }} />
                <Text style={styles.emptyStateTitle}>No Jobs Assigned Yet</Text>
                <Text style={styles.emptyStateText}>The admin will assign warehouse pickup jobs to you. Check back soon.</Text>
              </View>
            ) : (
              <FlatList
                data={shipments}
                keyExtractor={(item) => item.id}
                renderItem={renderJobCard}
                scrollEnabled={false}
              />
            )}
          </View>
        )}

        {activeTab === 1 && (
          <View style={styles.tabContent}>
            <PickupVehicleTab />
          </View>
        )}

        {activeTab === 2 && (
          <View style={styles.tabContent}>
             <View style={styles.glassCard}>
               <Text style={styles.sectionTitle}>Earnings Summary</Text>
               <Text style={{ fontSize: 14, color: '#64748b', marginBottom: 16 }}>Last 7 Days</Text>
               <View style={styles.chartContainer}>
                 {chartData.map((val, i) => {
                   // Calculate max dynamically or default to 1800
                   const maxVal = Math.max(...chartData, 1800);
                   const heightPct = (val / maxVal) * 150;
                   return (
                     <View key={i} style={styles.barWrapper}>
                       <Text style={styles.barLabelText}>₹{val >= 1000 ? (val/1000).toFixed(1)+'k' : val}</Text>
                       <View style={[styles.bar, { height: heightPct || 4 }]} />
                       <Text style={styles.barLabelText}>{i === 6 ? 'Today' : `Day ${i+1}`}</Text>
                     </View>
                   );
                 })}
               </View>
             </View>
          </View>
        )}

        {activeTab === 3 && (
          <View style={styles.tabContent}>
            <View style={styles.glassCard}>
              <Text style={styles.sectionTitle}>Contact Support</Text>
              <View style={styles.pickerWrapper}>
                <Picker selectedValue={supportCategory} onValueChange={setSupportCategory}>
                  <Picker.Item label="Select Category" value="" color="#94a3b8" />
                  <Picker.Item label="Payout Issue" value="payout" />
                  <Picker.Item label="Driver Issue" value="driver" />
                  <Picker.Item label="App Bug" value="bug" />
                </Picker>
              </View>
              <TextInput style={styles.input} placeholder="Subject" placeholderTextColor="#9ca3af" value={supportSubject} onChangeText={setSupportSubject} />
              <TextInput style={[styles.input, { height: 100, textAlignVertical: 'top' }]} placeholder="Describe your issue..." placeholderTextColor="#9ca3af" multiline value={supportMessage} onChangeText={setSupportMessage} />
              <TouchableOpacity style={styles.primaryButton} onPress={handleSupportSubmit}>
                <Text style={styles.primaryButtonText}>Submit Ticket</Text>
              </TouchableOpacity>
            </View>

            <Text style={[styles.sectionTitle, { marginTop: 16 }]}>Frequently Asked Questions</Text>
            {FAQ_ITEMS.map((faq, i) => (
              <View key={i} style={styles.faqCard}>
                <TouchableOpacity style={styles.faqHeader} onPress={() => setOpenFaq(openFaq === i ? null : i)}>
                  <Text style={[styles.faqQ, openFaq === i && { color: PICKUP_GREEN }]}>{faq.q}</Text>
                  <FontAwesome5 name={openFaq === i ? 'chevron-up' : 'chevron-down'} size={14} color={openFaq === i ? PICKUP_GREEN : '#94a3b8'} />
                </TouchableOpacity>
                {openFaq === i && (
                  <View style={styles.faqBody}>
                    <Text style={styles.faqA}>{faq.a}</Text>
                  </View>
                )}
              </View>
            ))}
          </View>
        )}

        {activeTab === 4 && (
          <View style={styles.tabContent}>
            <DriverProfileTab />
          </View>
        )}

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  contentContainer: { padding: 16, paddingBottom: 40 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  headerIconBox: { width: 36, height: 36, borderRadius: 10, backgroundColor: PICKUP_GREEN, alignItems: 'center', justifyContent: 'center', marginRight: 8 },
  headerTitle: { fontSize: 20, fontWeight: '800', color: '#1e293b' },
  earningsBadge: { backgroundColor: PICKUP_GREEN_GLOW, borderColor: PICKUP_GREEN_BORDER, borderWidth: 1, borderRadius: 12, padding: 10, alignItems: 'flex-end' },
  earningsLabel: { fontSize: 9, fontWeight: '700', color: '#64748b', letterSpacing: 0.5 },
  earningsValue: { fontSize: 18, fontWeight: '800', color: PICKUP_GREEN, marginTop: 2 },
  
  statsContainer: { flexDirection: 'row', marginBottom: 24 },
  statCard: { backgroundColor: '#ffffff', borderRadius: 16, padding: 16, marginRight: 12, minWidth: 120, shadowColor: PICKUP_GREEN, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 12, elevation: 2, borderTopWidth: 3, borderTopColor: PICKUP_GREEN, flexDirection: 'row', alignItems: 'center' },
  statIconContainer: { width: 40, height: 40, borderRadius: 10, backgroundColor: PICKUP_GREEN_GLOW, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  statValue: { fontSize: 22, fontWeight: '800', color: PICKUP_GREEN },
  statLabel: { fontSize: 12, color: '#64748b', marginTop: 2, fontWeight: '600' },

  tabsContainer: { flexDirection: 'row', marginBottom: 20, borderBottomWidth: 1, borderBottomColor: '#e2e8f0' },
  tabButton: { paddingVertical: 12, paddingHorizontal: 16, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  activeTabButton: { borderBottomColor: PICKUP_GREEN },
  tabText: { fontSize: 14, fontWeight: '600', color: '#64748b' },
  activeTabText: { color: PICKUP_GREEN },

  tabContent: { flex: 1 },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: '#1e293b', marginBottom: 12, marginTop: 0 },
  label: { fontSize: 14, fontWeight: '600', color: '#64748b', marginBottom: 6 },

  glassCard: { backgroundColor: '#ffffff', borderRadius: 16, padding: 20, borderWidth: 1, borderColor: '#f1f5f9', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 12, elevation: 2, marginBottom: 16 },
  
  input: { backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 10, padding: 14, marginBottom: 16, fontSize: 15, color: '#1e293b' },
  pickerWrapper: { borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 10, marginBottom: 16, backgroundColor: '#f8fafc', overflow: 'hidden' },
  
  primaryButton: { backgroundColor: PICKUP_GREEN, padding: 16, borderRadius: 10, alignItems: 'center', marginTop: 8 },
  primaryButtonText: { color: '#ffffff', fontSize: 16, fontWeight: '700' },

  jobCard: { backgroundColor: '#ffffff', borderRadius: 16, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: '#f1f5f9', borderLeftWidth: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
  jobHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  jobId: { fontSize: 12, color: '#94a3b8', fontFamily: 'monospace', fontWeight: '600' },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  badgeText: { fontSize: 11, fontWeight: '700' },
  routeContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  cityText: { fontSize: 16, fontWeight: '800', color: '#1e293b' },
  customerInfo: { flexDirection: 'row', alignItems: 'center', backgroundColor: PICKUP_GREEN_GLOW, padding: 8, borderRadius: 8, marginBottom: 12, borderWidth: 1, borderColor: PICKUP_GREEN_BORDER },
  customerText: { fontSize: 13, fontWeight: '600', color: '#1e293b' },
  phoneText: { fontSize: 12, color: '#64748b' },
  jobFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderTopColor: '#f1f5f9', paddingTop: 12, marginBottom: 12 },
  weightText: { fontSize: 13, color: '#64748b', fontWeight: '600' },
  payoutText: { fontSize: 15, fontWeight: '800', color: PICKUP_GREEN },
  actionButton: { padding: 12, borderRadius: 8, alignItems: 'center' },
  actionButtonText: { color: '#ffffff', fontSize: 14, fontWeight: '700' },
  completedTextContainer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', padding: 8 },
  completedText: { fontSize: 14, fontWeight: '700', color: '#00e664' },

  emptyState: { padding: 40, alignItems: 'center', backgroundColor: '#ffffff', borderRadius: 16, borderWidth: 1, borderColor: '#f1f5f9', borderStyle: 'dashed', marginTop: 20 },
  emptyStateTitle: { fontSize: 16, fontWeight: '700', color: '#64748b', marginBottom: 8 },
  emptyStateText: { fontSize: 14, color: '#94a3b8', textAlign: 'center', lineHeight: 20 },
  
  vehicleDetails: { marginTop: 4 },
  vehicleLabel: { fontSize: 13, color: '#64748b', marginBottom: 2, marginTop: 12 },
  vehicleValue: { fontSize: 16, color: '#1e293b', fontWeight: '700' },

  chartContainer: { flexDirection: 'row', alignItems: 'flex-end', height: 200, paddingBottom: 20, paddingTop: 20, justifyContent: 'space-between' },
  barWrapper: { alignItems: 'center', width: '13%' },
  bar: { width: '100%', backgroundColor: PICKUP_GREEN, borderRadius: 4, marginVertical: 4 },
  barLabelText: { fontSize: 10, color: '#94a3b8', fontWeight: '600' },

  faqCard: { backgroundColor: '#fff', borderRadius: 12, marginBottom: 10, borderWidth: 1, borderColor: '#e2e8f0', overflow: 'hidden' },
  faqHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, backgroundColor: '#f8fafc' },
  faqQ: { fontSize: 14, fontWeight: '700', color: '#1e293b', flex: 1, marginRight: 16 },
  faqBody: { padding: 16, borderTopWidth: 1, borderTopColor: '#e2e8f0' },
  faqA: { fontSize: 14, color: '#64748b', lineHeight: 22 }
});
