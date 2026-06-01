import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity, TextInput, Modal, Alert, ScrollView } from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import { Picker } from '@react-native-picker/picker';
import { apiV1 } from '../../api/config';

const AdminTrackTab = () => {
  const [shipments, setShipments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Modal State
  const [selectedDetailedShipment, setSelectedDetailedShipment] = useState<any>(null);
  const [statusOverrideTarget, setStatusOverrideTarget] = useState('');
  const [cancellationReasonText, setCancellationReasonText] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    fetchShipments();
  }, []);

  const fetchShipments = async () => {
    setLoading(true);
    try {
      const response = await apiV1.get('/shipments');
      setShipments(response.data.data || []);
    } catch (error) {
      console.error(error);
      setShipments([]);
    } finally {
      setLoading(false);
    }
  };

  const handleOverrideShipmentStatus = async () => {
    if (!statusOverrideTarget) {
      Alert.alert('Error', 'Please select a status to override');
      return;
    }
    setActionLoading(true);
    try {
      await apiV1.put(`/shipments/${selectedDetailedShipment.id}/status`, {
        status: statusOverrideTarget,
        cancellationReason: statusOverrideTarget === 'CANCELLED' ? cancellationReasonText || 'Override by Admin' : ''
      });
      Alert.alert('Success', `Shipment status successfully updated to ${statusOverrideTarget}`);
      setSelectedDetailedShipment(null);
      setStatusOverrideTarget('');
      setCancellationReasonText('');
      fetchShipments();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || err.message || 'Status override failed');
    } finally {
      setActionLoading(false);
    }
  };

  const filteredShipments = shipments.filter(s => 
    s.id?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.customerName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.pickupCity?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.dropCity?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'DELIVERED': return { bg: '#dcfce7', text: '#166534' };
      case 'CANCELLED': return { bg: '#fee2e2', text: '#991b1b' };
      case 'IN_TRANSIT': return { bg: '#e0f2fe', text: '#075985' };
      case 'ASSIGNED': return { bg: '#fef9c3', text: '#854d0e' };
      case 'PICKED': return { bg: '#fef3c7', text: '#d97706' };
      default: return { bg: '#f1f5f9', text: '#475569' }; // PENDING
    }
  };

  const renderItem = ({ item }: { item: any }) => {
    const statusStyle = getStatusColor(item.status);

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.shipmentId}>{item.trackingNumber || item.id?.substring(0, 12)}...</Text>
          <View style={[styles.badge, { backgroundColor: statusStyle.bg }]}>
            <Text style={[styles.badgeText, { color: statusStyle.text }]}>{item.status}</Text>
          </View>
        </View>

        <View style={styles.cardBody}>
          <View style={styles.detailRow}>
            <FontAwesome5 name="user" size={12} color="#64748b" style={styles.detailIcon} />
            <View>
              <Text style={styles.detailText}><Text style={styles.boldText}>{item.customerName || 'N/A'}</Text></Text>
              <Text style={styles.subText}>{item.customerPhone || 'No phone'}</Text>
            </View>
          </View>

          <View style={styles.detailRow}>
            <FontAwesome5 name="route" size={12} color="#64748b" style={styles.detailIcon} />
            <Text style={styles.detailText}>
              <Text style={styles.boldText}>{item.pickupCity}</Text> ➔ <Text style={styles.boldText}>{item.dropCity}</Text>
            </Text>
          </View>

          <View style={[styles.detailRow, { justifyContent: 'space-between', paddingRight: 20 }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <FontAwesome5 name="weight-hanging" size={12} color="#64748b" style={styles.detailIcon} />
              <Text style={styles.detailText}>{item.totalWeightKg || 0} kg</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <FontAwesome5 name="rupee-sign" size={12} color="#64748b" style={[styles.detailIcon, { width: 14 }]} />
              <Text style={[styles.detailText, styles.boldText]}>₹{item.estimatedCost || 0}</Text>
            </View>
          </View>
        </View>

        <View style={styles.actionRow}>
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => {
              setSelectedDetailedShipment(item);
              setStatusOverrideTarget(item.status);
              setCancellationReasonText('');
            }}
          >
            <FontAwesome5 name="info-circle" size={12} color="#1e293b" style={{ marginRight: 6 }} />
            <Text style={styles.actionText}>Details</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Track Shipments</Text>
      
      <View style={styles.searchContainer}>
        <FontAwesome5 name="search" size={16} color="#94a3b8" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by ID, route, customer details..."
          placeholderTextColor="#94a3b8"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#4f46e5" style={styles.loader} />
      ) : (
        <FlatList
          data={filteredShipments}
          keyExtractor={(item, index) => item.id?.toString() || index.toString()}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <FontAwesome5 name="box-open" size={40} color="#cbd5e1" style={{ marginBottom: 10 }} />
              <Text style={styles.empty}>No shipments found matching criteria.</Text>
            </View>
          }
        />
      )}

      {/* Shipment Details & Status Override Modal */}
      <Modal
        visible={!!selectedDetailedShipment}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setSelectedDetailedShipment(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Shipment Settings</Text>
              <TouchableOpacity onPress={() => setSelectedDetailedShipment(null)}>
                <FontAwesome5 name="times" size={20} color="#64748b" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              {selectedDetailedShipment && (
                <>
                  <Text style={styles.modalLabel}>Tracking Number / ID</Text>
                  <Text style={styles.modalValue}>{selectedDetailedShipment.trackingNumber || selectedDetailedShipment.id}</Text>

                  <Text style={styles.modalLabel}>Route Information</Text>
                  <Text style={styles.modalValue}>
                    {selectedDetailedShipment.pickupCity} ({selectedDetailedShipment.pickupAddress}) 
                    {" ➔ "} 
                    {selectedDetailedShipment.dropCity} ({selectedDetailedShipment.dropAddress})
                  </Text>

                  <Text style={styles.modalLabel}>Override Status</Text>
                  <View style={styles.pickerContainer}>
                    <Picker
                      selectedValue={statusOverrideTarget}
                      onValueChange={(itemValue) => setStatusOverrideTarget(itemValue)}
                    >
                      <Picker.Item label="Pending Assignment" value="PENDING" />
                      <Picker.Item label="Assigned" value="ASSIGNED" />
                      <Picker.Item label="Picked Up / Loaded" value="PICKED" />
                      <Picker.Item label="In Transit" value="IN_TRANSIT" />
                      <Picker.Item label="Delivered" value="DELIVERED" />
                      <Picker.Item label="Cancelled" value="CANCELLED" />
                    </Picker>
                  </View>

                  {statusOverrideTarget === 'CANCELLED' && (
                    <>
                      <Text style={styles.modalLabel}>Cancellation Reason</Text>
                      <TextInput
                        style={styles.modalInput}
                        placeholder="Reason for cancellation..."
                        value={cancellationReasonText}
                        onChangeText={setCancellationReasonText}
                        multiline
                      />
                    </>
                  )}
                </>
              )}
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity 
                style={[styles.modalButton, styles.modalButtonCancel]} 
                onPress={() => setSelectedDetailedShipment(null)}
                disabled={actionLoading}
              >
                <Text style={styles.modalButtonTextCancel}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.modalButton, styles.modalButtonSave]} 
                onPress={handleOverrideShipmentStatus}
                disabled={actionLoading}
              >
                <Text style={styles.modalButtonTextSave}>{actionLoading ? 'Saving...' : 'Save Override'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: '#f8fafc',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
    color: '#1e293b',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 8,
    paddingHorizontal: 12,
    marginBottom: 16,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    height: 40,
    fontSize: 14,
    color: '#1e293b',
  },
  loader: {
    marginTop: 32,
  },
  list: {
    paddingBottom: 20,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 5,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    paddingBottom: 10,
  },
  shipmentId: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748b',
    fontFamily: 'monospace',
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  cardBody: {
    marginBottom: 12,
    gap: 12,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  detailIcon: {
    width: 20,
    marginTop: 2,
  },
  detailText: {
    fontSize: 13,
    color: '#475569',
  },
  boldText: {
    color: '#1e293b',
    fontWeight: '600',
  },
  subText: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 2,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    paddingTop: 10,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  actionText: {
    color: '#1e293b',
    fontSize: 12,
    fontWeight: '600',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  empty: {
    textAlign: 'center',
    color: '#64748b',
    fontSize: 14,
  },

  /* Modal Styles */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 16,
    maxHeight: '80%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 5,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  modalBody: {
    padding: 20,
  },
  modalLabel: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#475569',
    marginBottom: 6,
    marginTop: 10,
  },
  modalValue: {
    fontSize: 15,
    color: '#1e293b',
    marginBottom: 10,
    backgroundColor: '#f8fafc',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 8,
    backgroundColor: '#f8fafc',
    marginBottom: 10,
    overflow: 'hidden',
  },
  modalInput: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 8,
    backgroundColor: '#f8fafc',
    padding: 12,
    fontSize: 15,
    color: '#1e293b',
    minHeight: 80,
    textAlignVertical: 'top',
    marginBottom: 10,
  },
  modalFooter: {
    flexDirection: 'row',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    gap: 12,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  modalButtonCancel: {
    backgroundColor: '#f1f5f9',
  },
  modalButtonSave: {
    backgroundColor: '#4f46e5',
  },
  modalButtonTextCancel: {
    color: '#475569',
    fontWeight: 'bold',
    fontSize: 15,
  },
  modalButtonTextSave: {
    color: '#ffffff',
    fontWeight: 'bold',
    fontSize: 15,
  },
});

export default AdminTrackTab;
