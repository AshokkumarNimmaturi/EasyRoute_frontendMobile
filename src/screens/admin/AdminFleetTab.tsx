import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity, Linking, TextInput } from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import { apiV1 } from '../../api/config';

const AdminFleetTab = () => {
  const [trucks, setTrucks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const fetchTrucks = async () => {
      try {
        const response = await apiV1.get('/admin/trucks/all');
        setTrucks(response.data.data || []);
      } catch (error) {
        console.error(error);
        setTrucks([]);
      } finally {
        setLoading(false);
      }
    };
    fetchTrucks();
  }, []);

  const filteredTrucks = trucks.filter(t => 
    t.registrationNumber?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    t.ownerName?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const renderItem = ({ item }: { item: any }) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.registration}>{item.registrationNumber}</Text>
        <View style={styles.badgeContainer}>
          <View style={[styles.badge, item.available ? styles.badgeOnline : styles.badgeOffline]}>
            <Text style={[styles.badgeText, item.available ? styles.textOnline : styles.textOffline]}>
              {item.available ? 'ONLINE' : 'OFFLINE'}
            </Text>
          </View>
          <View style={[styles.badge, item.verified ? styles.badgeApproved : styles.badgePending]}>
            <Text style={[styles.badgeText, item.verified ? styles.textApproved : styles.textPending]}>
              {item.verified ? 'APPROVED' : 'UNVERIFIED'}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.cardBody}>
        <View style={styles.detailRow}>
          <FontAwesome5 name="user" size={12} color="#64748b" style={styles.detailIcon} />
          <Text style={styles.detailText}>Owner: <Text style={styles.boldText}>{item.ownerName}</Text></Text>
        </View>
        <View style={styles.detailRow}>
          <FontAwesome5 name="truck" size={12} color="#64748b" style={styles.detailIcon} />
          <Text style={styles.detailText}>Type: <Text style={styles.boldText}>{item.truckType?.replace(/_/g, ' ')} ({item.capacityTons} Tons)</Text></Text>
        </View>
        <View style={styles.detailRow}>
          <FontAwesome5 name="map-marker-alt" size={12} color="#64748b" style={styles.detailIcon} />
          <Text style={styles.detailText}>Area: <Text style={styles.boldText}>{item.currentRouteArea || 'N/A'}</Text></Text>
        </View>
      </View>

      <View style={styles.actionRow}>
        {item.rcDocumentUrl ? (
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => Linking.openURL(item.rcDocumentUrl)}
          >
            <FontAwesome5 name="eye" size={12} color="#4f46e5" style={{ marginRight: 6 }} />
            <Text style={styles.actionText}>View RC</Text>
          </TouchableOpacity>
        ) : (
          <Text style={styles.noDocText}>No RC Uploaded</Text>
        )}
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Fleet Directory</Text>
      
      <View style={styles.searchContainer}>
        <FontAwesome5 name="search" size={16} color="#94a3b8" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by registration or owner..."
          placeholderTextColor="#94a3b8"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#4f46e5" style={styles.loader} />
      ) : (
        <FlatList
          data={filteredTrucks}
          keyExtractor={(item, index) => item.id?.toString() || index.toString()}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <FontAwesome5 name="clipboard-list" size={40} color="#cbd5e1" style={{ marginBottom: 10 }} />
              <Text style={styles.empty}>No vehicles found matching criteria.</Text>
            </View>
          }
        />
      )}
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
  registration: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0ea5e9', // Match web cyan color
    fontFamily: 'monospace',
  },
  badgeContainer: {
    flexDirection: 'row',
    gap: 6,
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
  badgeOnline: { backgroundColor: '#dcfce7' },
  textOnline: { color: '#166534' },
  badgeOffline: { backgroundColor: '#f1f5f9' },
  textOffline: { color: '#475569' },
  
  badgeApproved: { backgroundColor: '#dcfce7' },
  textApproved: { color: '#166534' },
  badgePending: { backgroundColor: '#fef9c3' },
  textPending: { color: '#854d0e' },

  cardBody: {
    marginBottom: 12,
    gap: 6,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailIcon: {
    width: 20,
  },
  detailText: {
    fontSize: 13,
    color: '#64748b',
  },
  boldText: {
    color: '#1e293b',
    fontWeight: '600',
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
    backgroundColor: '#eef2ff',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#c7d2fe',
  },
  actionText: {
    color: '#4f46e5',
    fontSize: 12,
    fontWeight: '600',
  },
  noDocText: {
    color: '#94a3b8',
    fontSize: 12,
    fontStyle: 'italic',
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
});

export default AdminFleetTab;
