import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { apiV1 } from '../../api/config';

const AdminApprovalsTab = () => {
  const [loading, setLoading] = useState(true);
  const [trucks, setTrucks] = useState<any[]>([]);

  useEffect(() => {
    const fetchApprovals = async () => {
      try {
        const response = await apiV1.get('/admin/trucks/pending');
        setTrucks(response.data.data || []);
      } catch (error) {
        setTrucks([]);
      } finally {
        setLoading(false);
      }
    };
    fetchApprovals();
  }, []);

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#6366f1" />
        <Text style={styles.loadingText}>Loading approvals...</Text>
      </View>
    );
  }

  return (
    <View style={styles.tabContent}>
      <Text style={styles.sectionTitle}>Pending Vehicle Approvals</Text>
      <FlatList
        data={trucks}
        keyExtractor={item => item.id.toString()}
        ListEmptyComponent={
          <View style={{ padding: 20, alignItems: 'center' }}>
            <Text style={{ color: '#64748b' }}>No pending approvals.</Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.listItemCard}>
            <Text style={styles.listDetail}>Transporter ID: {item.ownerId || item.id}</Text>
            <Text style={[styles.listTitle, { color: '#8b5cf6', marginVertical: 4 }]}>{item.registrationNumber || 'N/A'}</Text>
            <Text style={styles.listSubtitle}>Type: {item.truckType} | Load: {item.capacityTons || 0} Tons</Text>
            <View style={styles.cardDetailsBox}>
              <Text style={styles.listDetail}>Owner Name: {item.ownerName || 'Unknown'}</Text>
            </View>
            <View style={styles.actionRow}>
              <TouchableOpacity style={[styles.actionBtn, styles.actionBtnDanger]}>
                <Text style={styles.actionBtnText}>Reject</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.actionBtn, styles.actionBtnPrimary]}>
                <Text style={styles.actionBtnText}>Approve</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 12, color: '#64748b', fontSize: 14 },
  tabContent: { flex: 1, padding: 16 },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 12,
    marginTop: 8,
  },
  listItemCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  listTitle: { fontSize: 16, fontWeight: '600', color: '#1e293b' },
  listSubtitle: { fontSize: 14, color: '#64748b', marginBottom: 4 },
  listDetail: { fontSize: 13, color: '#94a3b8' },
  cardDetailsBox: {
    backgroundColor: '#f8fafc',
    padding: 10,
    borderRadius: 8,
    marginTop: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 12,
    gap: 8,
  },
  actionBtn: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnPrimary: { backgroundColor: '#10b981', marginLeft: 8 },
  actionBtnDanger: { backgroundColor: '#ef4444' },
  actionBtnText: { color: '#ffffff', fontSize: 13, fontWeight: '600' },
});

export default AdminApprovalsTab;
