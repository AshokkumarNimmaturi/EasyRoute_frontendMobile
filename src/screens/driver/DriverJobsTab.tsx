import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, TouchableOpacity, Alert, Modal } from 'react-native';
import { apiV1 } from '../../api/config';
import { FontAwesome5 } from '@expo/vector-icons';

const DriverJobsTab = () => {
  const [loading, setLoading] = useState(true);
  const [jobs, setJobs] = useState<any[]>([]);
  const [trucks, setTrucks] = useState<any[]>([]);
  
  const [partnerModalVisible, setPartnerModalVisible] = useState(false);
  const [partnerModalJob, setPartnerModalJob] = useState<any>(null);
  const [pickupPartners, setPickupPartners] = useState<any[]>([]);
  const [partnersLoading, setPartnersLoading] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const trucksRes = await apiV1.get('/trucks/mine');
      setTrucks(trucksRes.data?.data || []);

      const jobsRes = await apiV1.get('/shipments');
      setJobs(jobsRes.data?.data || []);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleProgressShipment = async (shipmentId: string, nextStatus: string) => {
    try {
      await apiV1.put(`/shipments/${shipmentId}/status`, { status: nextStatus });
      Alert.alert('Success', `Shipment status updated to: ${nextStatus}`);
      fetchData();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to update status');
    }
  };

  const openPartnerModal = async (job: any) => {
    setPartnerModalJob(job);
    setPartnerModalVisible(true);
    setPartnersLoading(true);
    setPickupPartners([]);
    try {
      const res = await apiV1.get(`/trucks/pickup-partners?city=${job.pickupCity}`);
      setPickupPartners(res.data?.data || []);
    } catch (err) {
      setPickupPartners([]);
    } finally {
      setPartnersLoading(false);
    }
  };

  const handleAssignPartner = async (partner: any) => {
    try {
      await apiV1.put(`/shipments/${partnerModalJob.id}/pickup-partner?partnerId=${partner.ownerId}`);
      Alert.alert('Success', 'Pickup Partner Assigned Successfully');
      setPartnerModalVisible(false);
      setPartnerModalJob(null);
      fetchData();
    } catch (err) {
      Alert.alert('Error', 'Failed to assign partner');
    }
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#6366f1" />
      </View>
    );
  }

  const hasTruck = trucks.length > 0;
  const mainTruck = hasTruck ? trucks[0] : null;

  if (!hasTruck) {
    return (
      <View style={styles.emptyContainer}>
        <FontAwesome5 name="shield-alt" size={48} color="#cbd5e1" style={{ marginBottom: 16 }} />
        <Text style={styles.emptyTitle}>Awaiting Vehicle Registration</Text>
        <Text style={styles.emptySub}>Register your vehicle to receive cargo jobs.</Text>
      </View>
    );
  }

  if (!mainTruck.verified) {
    return (
      <View style={styles.emptyContainer}>
        <FontAwesome5 name="clock" size={48} color="#f59e0b" style={{ marginBottom: 16 }} />
        <Text style={styles.emptyTitle}>Verification Pending</Text>
        <Text style={styles.emptySub}>The administrator is reviewing your registration documents.</Text>
      </View>
    );
  }

  if (jobs.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <FontAwesome5 name="map-marked-alt" size={48} color="#cbd5e1" style={{ marginBottom: 16 }} />
        <Text style={styles.emptyTitle}>No Jobs Assigned</Text>
        <Text style={styles.emptySub}>When the administrator assigns cargo bookings matching your vehicle, they will appear here.</Text>
      </View>
    );
  }

  const activeList = jobs.filter((j) => j.status === 'ASSIGNED' || j.status === 'PICKED' || j.status === 'IN_TRANSIT');
  const otherList = jobs.filter((j) => j.status !== 'ASSIGNED' && j.status !== 'PICKED' && j.status !== 'IN_TRANSIT');
  const displayList = activeList.length > 0 ? activeList : otherList;

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'IN_TRANSIT': return '#06b6d4';
      case 'ASSIGNED': return '#3b82f6';
      case 'PICKED': return '#d946ef';
      case 'DELIVERED': return '#10b981';
      case 'CANCELLED': return '#ef4444';
      default: return '#cbd5e1';
    }
  };

  const renderJobCard = (job: any) => {
    const borderColor = getStatusColor(job.status);
    
    return (
      <View key={job.id} style={[styles.jobCard, { borderLeftColor: borderColor }]}>
        <View style={styles.jobHeader}>
          <View>
            <Text style={styles.jobId}>JOB #{job.trackingNumber || job.id?.substring(0, 8)}</Text>
            <View style={styles.routeRow}>
              <Text style={styles.routeCity}>{job.pickupCity}</Text>
              <FontAwesome5 name="arrow-right" size={12} color="#64748b" style={{ marginHorizontal: 8 }} />
              <Text style={styles.routeCity}>{job.dropCity}</Text>
            </View>
          </View>
          <View style={[styles.badge, { backgroundColor: `${borderColor}15` }]}>
            <Text style={[styles.badgeText, { color: borderColor }]}>{job.status}</Text>
          </View>
        </View>

        <View style={styles.jobDetails}>
          <Text style={styles.addressText}><Text style={styles.boldLabel}>Pickup:</Text> {job.pickupAddress}</Text>
          <Text style={styles.addressText}><Text style={styles.boldLabel}>Delivery:</Text> {job.dropAddress}</Text>
          <View style={styles.metricsRow}>
            <Text style={styles.metricText}><FontAwesome5 name="box" size={10} /> Weight: {job.totalWeightKg} kg</Text>
            <Text style={styles.earningsText}>Your Earnings: ₹{Math.round((job.estimatedCost || 0) * 0.9).toLocaleString('en-IN')}</Text>
          </View>
        </View>

        <View style={styles.customerBox}>
          <FontAwesome5 name="user" size={12} color="#64748b" style={{ marginRight: 8 }} />
          <Text style={styles.customerName}>{job.customerName}</Text>
          <FontAwesome5 name="phone" size={10} color="#64748b" style={{ marginRight: 6 }} />
          <Text style={styles.customerPhone}>{job.customerPhone}</Text>
        </View>

        <View style={styles.actionsRow}>
          {job.status === 'ASSIGNED' && !job.pickupPartnerId && (
            <TouchableOpacity style={styles.actionBtnSecondary} onPress={() => openPartnerModal(job)}>
              <FontAwesome5 name="truck" size={12} color="#4f46e5" style={{ marginRight: 6 }} />
              <Text style={styles.actionBtnTextSecondary}>Assign Pickup</Text>
            </TouchableOpacity>
          )}
          {job.status === 'ASSIGNED' && (
            <TouchableOpacity style={styles.actionBtnPrimary} onPress={() => handleProgressShipment(job.id, 'PICKED')}>
              <FontAwesome5 name="play" size={12} color="#fff" style={{ marginRight: 6 }} />
              <Text style={styles.actionBtnTextPrimary}>Confirm Loaded</Text>
            </TouchableOpacity>
          )}
          {job.status === 'PICKED' && (
            <TouchableOpacity style={[styles.actionBtnPrimary, { backgroundColor: '#8b5cf6', flex: 1 }]} onPress={() => handleProgressShipment(job.id, 'IN_TRANSIT')}>
              <FontAwesome5 name="play" size={12} color="#fff" style={{ marginRight: 6 }} />
              <Text style={styles.actionBtnTextPrimary}>Depart (In Transit)</Text>
            </TouchableOpacity>
          )}
          {job.status === 'IN_TRANSIT' && (
            <TouchableOpacity style={[styles.actionBtnPrimary, { backgroundColor: '#10b981', flex: 1 }]} onPress={() => handleProgressShipment(job.id, 'DELIVERED')}>
              <FontAwesome5 name="check" size={12} color="#fff" style={{ marginRight: 6 }} />
              <Text style={styles.actionBtnTextPrimary}>Complete Delivery</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        {activeList.length > 0 && (
          <Text style={styles.listLabel}>Showing {activeList.length} active job(s)</Text>
        )}
        {displayList.map(renderJobCard)}
      </ScrollView>

      {/* Partner Assignment Modal */}
      <Modal animationType="fade" transparent={true} visible={partnerModalVisible} onRequestClose={() => setPartnerModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Assign Pickup Partner</Text>
            <Text style={styles.modalBody}>Select a partner for Job #{partnerModalJob?.id?.slice(0, 8)}</Text>
            
            {partnersLoading ? (
              <ActivityIndicator size="small" color="#6366f1" style={{ marginVertical: 20 }} />
            ) : pickupPartners.length === 0 ? (
              <Text style={styles.modalEmpty}>No pickup partners found in {partnerModalJob?.pickupCity}.</Text>
            ) : (
              <ScrollView style={{ width: '100%', maxHeight: 200 }}>
                {pickupPartners.map(p => (
                  <TouchableOpacity key={p.id} style={styles.partnerOption} onPress={() => handleAssignPartner(p)}>
                    <Text style={styles.partnerName}>{p.registrationNumber} ({p.truckType})</Text>
                    <Text style={styles.partnerStatus}>{p.verified ? 'Verified' : 'Pending'}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
            
            <TouchableOpacity style={styles.closeBtn} onPress={() => setPartnerModalVisible(false)}>
              <Text style={styles.closeBtnText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  container: { flex: 1, backgroundColor: '#f8fafc' },
  content: { padding: 16, paddingBottom: 40 },
  emptyContainer: {
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 40,
    backgroundColor: '#fff',
    marginHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 8,
  },
  emptySub: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 20,
  },
  listLabel: {
    fontSize: 13,
    color: '#64748b',
    marginBottom: 12,
  },
  jobCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  jobHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  jobId: {
    fontSize: 11,
    fontFamily: 'monospace',
    color: '#64748b',
    marginBottom: 4,
  },
  routeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  routeCity: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: 'bold',
  },
  jobDetails: {
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    paddingTop: 12,
    marginBottom: 12,
  },
  addressText: {
    fontSize: 13,
    color: '#475569',
    marginBottom: 4,
    lineHeight: 18,
  },
  boldLabel: {
    fontWeight: 'bold',
    color: '#1e293b',
  },
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  metricText: {
    fontSize: 12,
    color: '#64748b',
  },
  earningsText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#10b981',
  },
  customerBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    padding: 10,
    borderRadius: 8,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  customerName: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  customerPhone: {
    fontSize: 12,
    color: '#64748b',
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  actionBtnPrimary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#4f46e5',
    paddingVertical: 10,
    borderRadius: 8,
  },
  actionBtnTextPrimary: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 13,
  },
  actionBtnSecondary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#eef2ff',
    paddingVertical: 10,
    borderRadius: 8,
  },
  actionBtnTextSecondary: {
    color: '#4f46e5',
    fontWeight: 'bold',
    fontSize: 13,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    width: '100%',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 6,
  },
  modalBody: {
    fontSize: 13,
    color: '#64748b',
    marginBottom: 20,
  },
  modalEmpty: {
    fontSize: 14,
    color: '#94a3b8',
    marginBottom: 20,
  },
  partnerOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: '#f8fafc',
    borderRadius: 8,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  partnerName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1e293b',
  },
  partnerStatus: {
    fontSize: 12,
    color: '#10b981',
    fontWeight: 'bold',
  },
  closeBtn: {
    marginTop: 16,
    backgroundColor: '#f1f5f9',
    paddingVertical: 12,
    borderRadius: 8,
    width: '100%',
    alignItems: 'center',
  },
  closeBtnText: {
    color: '#475569',
    fontWeight: 'bold',
    fontSize: 14,
  },
});

export default DriverJobsTab;
