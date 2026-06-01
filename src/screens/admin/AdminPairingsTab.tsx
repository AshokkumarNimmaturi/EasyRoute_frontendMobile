import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity, Modal, TextInput, ScrollView, Alert } from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import { Picker } from '@react-native-picker/picker';
import { apiV1 } from '../../api/config';

const AdminPairingsTab = () => {
  const [pendingShipments, setPendingShipments] = useState<any[]>([]);
  const [allTrucks, setAllTrucks] = useState<any[]>([]);
  
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  // Pairing State
  const [selectedShipment, setSelectedShipment] = useState<any>(null);
  const [consolidationCandidates, setConsolidationCandidates] = useState<any[]>([]);
  const [selectedConsolidationIds, setSelectedConsolidationIds] = useState<string[]>([]);
  
  const [routeSearch, setRouteSearch] = useState('');
  const [selectedTruckId, setSelectedTruckId] = useState('');
  const [loadingConsolidation, setLoadingConsolidation] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [shipmentsRes, trucksRes] = await Promise.all([
        apiV1.get('/shipments?status=PENDING'),
        apiV1.get('/admin/trucks/all')
      ]);
      setPendingShipments(shipmentsRes.data.data || []);
      setAllTrucks(trucksRes.data.data || []);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectPairing = async (shipment: any) => {
    setSelectedShipment(shipment);
    setSelectedConsolidationIds([]);
    setConsolidationCandidates([]);
    setSelectedTruckId('');
    setRouteSearch(shipment.pickupCity || shipment.pickupAddress || '');
    
    setLoadingConsolidation(true);
    try {
      const res = await apiV1.get(`/shipments/${shipment.id}/consolidation`);
      setConsolidationCandidates(res.data.data || []);
    } catch (err) {
      Alert.alert('Error', 'Error loading consolidation candidates');
    } finally {
      setLoadingConsolidation(false);
    }
  };

  const toggleConsolidationSelection = (id: string) => {
    if (selectedConsolidationIds.includes(id)) {
      setSelectedConsolidationIds(selectedConsolidationIds.filter(x => x !== id));
    } else {
      setSelectedConsolidationIds([...selectedConsolidationIds, id]);
    }
  };

  const handleAssignPairing = async () => {
    if (!selectedTruckId) {
      Alert.alert('Error', 'Please select a vehicle to assign');
      return;
    }

    setActionLoading(true);
    try {
      if (selectedConsolidationIds.length > 0) {
        // Bulk Assign (Consolidated Batch)
        const shipmentIds = [selectedShipment.id, ...selectedConsolidationIds];
        await apiV1.put('/admin/shipments/bulk-assign', {
          shipmentIds,
          truckId: selectedTruckId
        });
        Alert.alert('Success', 'Consolidated batch assigned successfully');
      } else {
        // Single Assign
        await apiV1.put(`/admin/shipments/${selectedShipment.id}/assign`, {
          truckId: selectedTruckId
        });
        Alert.alert('Success', 'Truck assigned to shipment successfully');
      }
      setSelectedShipment(null);
      setSelectedConsolidationIds([]);
      setSelectedTruckId('');
      fetchData(); // Refresh data
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || err.message || 'Assignment failed');
    } finally {
      setActionLoading(false);
    }
  };

  // Filter trucks for pairing
  const availableTrucks = allTrucks.filter(t => t.verified && t.available);
  
  const filteredTrucksForDropdown = availableTrucks.filter(tr => {
    if (!routeSearch) return true;
    const searchStr = routeSearch.toLowerCase();
    const routeArea = (tr.currentRouteArea || '').toLowerCase();
    
    if (routeArea.includes(searchStr)) return true;
    if (searchStr.length >= 3 && routeArea.includes(searchStr.substring(0, 3))) return true;
    
    const searchWords = searchStr.split(/[\s,.-]+/);
    const routeWords = routeArea.split(/[\s,.-]+/);
    
    for (let sw of searchWords) {
      if (sw.length >= 3) {
        for (let rw of routeWords) {
          if (rw.includes(sw.substring(0,3)) || sw.includes(rw.substring(0,3))) {
            return true;
          }
        }
      }
    }
    return false;
  });

  const renderShipmentItem = ({ item }: { item: any }) => (
    <TouchableOpacity 
      style={styles.card} 
      activeOpacity={0.7}
      onPress={() => handleSelectPairing(item)}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
        <Text style={styles.shipmentId}>ID: {item.trackingNumber || item.id?.substring(0,8)}...</Text>
        <Text style={styles.cost}>₹{item.estimatedCost}</Text>
      </View>
      
      <View style={styles.routeContainer}>
        <Text style={styles.routeCity}>{item.pickupCity}</Text>
        <FontAwesome5 name="arrow-right" size={12} color="#64748b" style={{ marginHorizontal: 8 }} />
        <Text style={styles.routeCity}>{item.dropCity}</Text>
      </View>
      
      <View style={styles.metricsContainer}>
        <Text style={styles.metricText}>Weight: {item.totalWeightKg} kg</Text>
        <Text style={styles.metricText}>Items: {item.items?.length || 0}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <FontAwesome5 name="layer-group" size={20} color="#1e293b" style={{ marginRight: 10 }} />
        <Text style={styles.title}>Unassigned Bookings ({pendingShipments.length})</Text>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#4f46e5" style={styles.loader} />
      ) : (
        <FlatList
          data={pendingShipments}
          keyExtractor={(item, index) => item.id?.toString() || index.toString()}
          renderItem={renderShipmentItem}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <FontAwesome5 name="check-circle" size={48} color="#10b981" style={{ marginBottom: 12 }} />
              <Text style={styles.emptyTitle}>All Cargo Assigned</Text>
              <Text style={styles.emptySubtitle}>Every booked shipment has been successfully mapped to a transporter.</Text>
            </View>
          }
        />
      )}

      {/* Consolidation Modal */}
      <Modal
        visible={!!selectedShipment}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setSelectedShipment(null)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Consolidation & Pairing</Text>
            <TouchableOpacity onPress={() => setSelectedShipment(null)}>
              <FontAwesome5 name="times" size={20} color="#64748b" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalBody}>
            {selectedShipment && (
              <>
                {/* Base Booking */}
                <View style={styles.sectionCard}>
                  <Text style={styles.sectionSubtitle}>SELECTED BASE BOOKING</Text>
                  <View style={[styles.routeContainer, { marginTop: 4, marginBottom: 8 }]}>
                    <Text style={[styles.routeCity, { fontSize: 16 }]}>{selectedShipment.pickupCity}</Text>
                    <FontAwesome5 name="arrow-right" size={14} color="#64748b" style={{ marginHorizontal: 8 }} />
                    <Text style={[styles.routeCity, { fontSize: 16 }]}>{selectedShipment.dropCity}</Text>
                  </View>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <Text style={styles.baseInfoText}>Weight: <Text style={{fontWeight:'bold'}}>{selectedShipment.totalWeightKg} kg</Text> | Fare: ₹{selectedShipment.estimatedCost}</Text>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={{ fontSize: 12, fontWeight: 'bold', color: '#1e293b' }}>Customer</Text>
                      <Text style={{ fontSize: 12, color: '#475569' }}>{selectedShipment.customerName}</Text>
                      <Text style={{ fontSize: 12, color: '#475569', fontFamily: 'monospace' }}>{selectedShipment.customerPhone}</Text>
                    </View>
                  </View>
                </View>

                {/* Consolidation Candidates */}
                <Text style={styles.sectionTitle}>Consolidation Candidates</Text>
                {loadingConsolidation ? (
                  <ActivityIndicator size="small" color="#4f46e5" style={{ marginVertical: 20 }} />
                ) : consolidationCandidates.length === 0 ? (
                  <View style={styles.infoBox}>
                    <Text style={styles.infoText}>No other pending bookings match this specific route for consolidation.</Text>
                  </View>
                ) : (
                  <View style={styles.candidatesList}>
                    {consolidationCandidates.map(cand => {
                      const isSelected = selectedConsolidationIds.includes(cand.id);
                      return (
                        <TouchableOpacity 
                          key={cand.id} 
                          style={[styles.candidateCard, isSelected && styles.candidateSelected]}
                          onPress={() => toggleConsolidationSelection(cand.id)}
                          activeOpacity={0.7}
                        >
                          <View style={styles.checkbox}>
                            {isSelected && <FontAwesome5 name="check" size={10} color="#fff" />}
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.candId}>ID: {cand.trackingNumber || cand.id.substring(0,8)}... | Cargo: {cand.totalWeightKg} kg</Text>
                            <Text style={styles.candInfo}>Val: ₹{cand.estimatedCost} | {cand.pickupAddress}</Text>
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )}

                {/* Assignment Controls */}
                <Text style={[styles.sectionTitle, { marginTop: 20 }]}>Search Route / Location</Text>
                <View style={styles.searchBox}>
                  <FontAwesome5 name="search" size={14} color="#94a3b8" style={{ marginRight: 8 }} />
                  <TextInput
                    style={styles.searchInput}
                    placeholder="Search by city or area..."
                    value={routeSearch}
                    onChangeText={setRouteSearch}
                  />
                </View>

                <Text style={styles.sectionTitle}>Assign Approved Carrier</Text>
                <View style={styles.pickerContainer}>
                  <Picker
                    selectedValue={selectedTruckId}
                    onValueChange={(itemValue) => setSelectedTruckId(itemValue)}
                  >
                    <Picker.Item label="Select available verified truck..." value="" />
                    {filteredTrucksForDropdown.map(tr => (
                      <Picker.Item 
                        key={tr.id} 
                        label={`${tr.registrationNumber} (${tr.ownerName}) - Route: ${tr.currentRouteArea || 'N/A'} (Max: ${tr.capacityTons}T)`} 
                        value={tr.id} 
                      />
                    ))}
                  </Picker>
                </View>
                <Text style={styles.hintText}>*Only approved, verified carriers matching the location are shown.</Text>
                
                <View style={{ height: 40 }} />
              </>
            )}
          </ScrollView>

          <View style={styles.modalFooter}>
            <TouchableOpacity 
              style={[styles.modalBtn, { backgroundColor: '#f1f5f9' }]}
              onPress={() => setSelectedShipment(null)}
              disabled={actionLoading}
            >
              <Text style={{ color: '#475569', fontWeight: 'bold' }}>Cancel</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.modalBtn, { backgroundColor: '#4f46e5', flex: 2, opacity: selectedTruckId ? 1 : 0.5 }]}
              onPress={handleAssignPairing}
              disabled={actionLoading || !selectedTruckId}
            >
              <Text style={{ color: '#fff', fontWeight: 'bold' }}>
                {actionLoading 
                  ? 'Pairing Carrier...' 
                  : selectedConsolidationIds.length > 0 
                    ? `Assign Batch (${selectedConsolidationIds.length + 1})` 
                    : 'Assign Carrier'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc', padding: 16 },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  title: { fontSize: 20, fontWeight: 'bold', color: '#1e293b' },
  loader: { marginTop: 32 },
  list: { paddingBottom: 20 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  shipmentId: { fontFamily: 'monospace', fontSize: 13, color: '#64748b' },
  cost: { color: '#4f46e5', fontWeight: 'bold', fontSize: 14 },
  routeContainer: { flexDirection: 'row', alignItems: 'center', marginVertical: 8 },
  routeCity: { fontSize: 15, fontWeight: 'bold', color: '#1e293b' },
  metricsContainer: { flexDirection: 'row', justifyContent: 'space-between' },
  metricText: { fontSize: 12, color: '#64748b' },
  
  emptyContainer: { alignItems: 'center', justifyContent: 'center', height: 300 },
  emptyTitle: { fontSize: 18, fontWeight: 'bold', color: '#1e293b', marginBottom: 4 },
  emptySubtitle: { fontSize: 13, color: '#64748b', textAlign: 'center', paddingHorizontal: 20 },

  modalContainer: { flex: 1, backgroundColor: '#f8fafc' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', padding: 20, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e2e8f0' },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: '#1e293b' },
  modalBody: { padding: 16 },
  
  sectionCard: { backgroundColor: '#fff', padding: 16, borderRadius: 12, borderWidth: 1, borderColor: '#e2e8f0', marginBottom: 20 },
  sectionSubtitle: { fontSize: 11, color: '#64748b', fontWeight: 'bold' },
  baseInfoText: { fontSize: 13, color: '#475569' },
  
  sectionTitle: { fontSize: 14, fontWeight: 'bold', color: '#334155', marginBottom: 8 },
  infoBox: { backgroundColor: '#e2e8f0', padding: 12, borderRadius: 8 },
  infoText: { fontSize: 13, color: '#475569' },
  
  candidatesList: { gap: 8 },
  candidateCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', padding: 12, borderRadius: 8, borderWidth: 1, borderColor: '#e2e8f0' },
  candidateSelected: { backgroundColor: '#f0fdf4', borderColor: '#22c55e' },
  checkbox: { width: 18, height: 18, borderRadius: 4, borderWidth: 1, borderColor: '#cbd5e1', marginRight: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' },
  candId: { fontSize: 12, fontWeight: '600', color: '#1e293b' },
  candInfo: { fontSize: 11, color: '#64748b', marginTop: 2 },
  
  searchBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 8, paddingHorizontal: 12, marginBottom: 20 },
  searchInput: { flex: 1, height: 44, fontSize: 14, color: '#1e293b' },
  
  pickerContainer: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 8, overflow: 'hidden' },
  hintText: { fontSize: 11, color: '#94a3b8', marginTop: 4 },
  
  modalFooter: { flexDirection: 'row', padding: 16, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#e2e8f0', gap: 12 },
  modalBtn: { flex: 1, paddingVertical: 14, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
});

export default AdminPairingsTab;
