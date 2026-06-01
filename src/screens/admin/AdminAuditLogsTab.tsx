import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator } from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import { apiV1 } from '../../api/config';

const AdminAuditLogsTab = () => {
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAuditLogs();
  }, []);

  const fetchAuditLogs = async () => {
    try {
      const res = await apiV1.get('/admin/audit-logs');
      setAuditLogs(res.data.data || []);
    } catch (error) {
      console.error('Error fetching audit logs:', error);
      setAuditLogs([]);
    } finally {
      setLoading(false);
    }
  };

  const renderLogItem = ({ item }: { item: any }) => {
    const isNegativeAction = item.action?.includes('REJECT') || item.action?.includes('SUSPEND');
    
    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.actionBadgeContainer}>
            <View style={[styles.actionBadge, { backgroundColor: isNegativeAction ? '#fee2e2' : '#dcfce7' }]}>
              <Text style={[styles.actionText, { color: isNegativeAction ? '#991b1b' : '#166534' }]}>
                {item.action}
              </Text>
            </View>
          </View>
          <Text style={styles.timestamp}>
            {new Date(item.createdAt).toLocaleString()}
          </Text>
        </View>

        <View style={styles.cardBody}>
          <View style={styles.detailRow}>
            <FontAwesome5 name="user-shield" size={12} color="#64748b" style={styles.icon} />
            <Text style={styles.detailText}>Admin: <Text style={styles.boldText}>{item.userEmail}</Text></Text>
          </View>
          
          <View style={styles.detailRow}>
            <FontAwesome5 name="cube" size={12} color="#64748b" style={styles.icon} />
            <Text style={styles.detailText}>
              Object: <Text style={styles.boldText}>{item.entityType}</Text>
              {item.entityId ? <Text style={styles.monoText}> (ID: {item.entityId.substring(0, 8)}...)</Text> : ''}
            </Text>
          </View>

          <View style={styles.detailRow}>
            <FontAwesome5 name="network-wired" size={12} color="#64748b" style={styles.icon} />
            <Text style={styles.detailText}>Host IP: <Text style={styles.monoText}>{item.ipAddress || 'Unknown'}</Text></Text>
          </View>
        </View>

        {item.notes && (
          <View style={styles.notesContainer}>
            <FontAwesome5 name="comment-alt" size={12} color="#475569" style={{ marginRight: 6, marginTop: 2 }} />
            <Text style={styles.notesText}>{item.notes}</Text>
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <FontAwesome5 name="shield-alt" size={20} color="#1e293b" style={{ marginRight: 10 }} />
        <Text style={styles.title}>Platform Audit Log Viewer</Text>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#4f46e5" style={styles.loader} />
      ) : (
        <FlatList
          data={auditLogs}
          keyExtractor={(item, index) => item.id?.toString() || index.toString()}
          renderItem={renderLogItem}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <FontAwesome5 name="clipboard-list" size={40} color="#cbd5e1" style={{ marginBottom: 12 }} />
              <Text style={styles.emptyText}>No audit logs found.</Text>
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
    backgroundColor: '#f8fafc',
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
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
  actionBadgeContainer: {
    flexDirection: 'row',
  },
  actionBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  actionText: {
    fontSize: 11,
    fontWeight: 'bold',
  },
  timestamp: {
    fontSize: 12,
    color: '#94a3b8',
  },
  cardBody: {
    gap: 8,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  icon: {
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
  monoText: {
    fontFamily: 'monospace',
    color: '#64748b',
    fontSize: 12,
  },
  notesContainer: {
    flexDirection: 'row',
    backgroundColor: '#f1f5f9',
    padding: 12,
    borderRadius: 8,
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  notesText: {
    fontSize: 13,
    color: '#475569',
    flex: 1,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    color: '#64748b',
    fontSize: 14,
  },
});

export default AdminAuditLogsTab;
