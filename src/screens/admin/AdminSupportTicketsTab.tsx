import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, TextInput, TouchableOpacity, Alert } from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import { Picker } from '@react-native-picker/picker';
import { apiV1 } from '../../api/config';

const AdminSupportTicketsTab = () => {
  const [tickets, setTickets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [ticketReplyMap, setTicketReplyMap] = useState<{ [key: string]: string }>({});
  const [ticketStatusMap, setTicketStatusMap] = useState<{ [key: string]: string }>({});
  const [ticketReplyLoading, setTicketReplyLoading] = useState<{ [key: string]: boolean }>({});

  useEffect(() => {
    fetchTickets();
  }, []);

  const fetchTickets = async () => {
    try {
      const res = await apiV1.get('/tickets/admin/all');
      setTickets(res.data.data || []);
    } catch (error) {
      console.error('Error fetching tickets:', error);
      Alert.alert('Error', 'Failed to load support tickets.');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateTicket = async (ticketId: string) => {
    const ticket = tickets.find(t => t.id === ticketId);
    if (!ticket) return;

    const replyText = ticketReplyMap[ticketId] ?? ticket.adminReply ?? '';
    const replyStatus = ticketStatusMap[ticketId] ?? ticket.status;

    setTicketReplyLoading(prev => ({ ...prev, [ticketId]: true }));
    try {
      const res = await apiV1.put(`/tickets/admin/${ticketId}/reply`, {
        adminReply: replyText,
        status: replyStatus,
      });
      // Update in list
      setTickets(prev => prev.map(t => (t.id === ticketId ? res.data.data : t)));
      Alert.alert('Success', 'Ticket updated successfully');
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || err.message || 'Failed to update ticket');
    } finally {
      setTicketReplyLoading(prev => ({ ...prev, [ticketId]: false }));
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'OPEN': return '#3b82f6';
      case 'IN_PROGRESS': return '#f59e0b';
      case 'RESOLVED': return '#10b981';
      case 'CLOSED': return '#6b7280';
      default: return '#6b7280';
    }
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'ROLE_DRIVER': return '#6366f1';
      case 'ROLE_CUSTOMER': return '#10b981';
      case 'ROLE_PICKUP': return '#f59e0b';
      case 'ROLE_ADMIN': return '#ef4444';
      default: return '#6b7280';
    }
  };

  const renderTicketItem = ({ item }: { item: any }) => {
    const statusColor = getStatusColor(item.status);
    const roleColor = getRoleColor(item.raisedByRole);
    
    const currentReplyText = ticketReplyMap[item.id] ?? item.adminReply ?? '';
    const currentStatus = ticketStatusMap[item.id] ?? item.status;
    const isUpdating = ticketReplyLoading[item.id];

    return (
      <View style={[styles.card, { borderLeftColor: statusColor }]}>
        {/* Header Row */}
        <View style={styles.cardHeader}>
          <View style={{ flex: 1, paddingRight: 10 }}>
            <Text style={styles.metaText}>
              #{item.id?.substring(0, 8)} • {item.category} • {new Date(item.createdAt).toLocaleString()}
            </Text>
            <Text style={styles.subjectText}>{item.subject}</Text>
          </View>
        </View>

        <View style={styles.badgesRow}>
          <View style={[styles.badge, { backgroundColor: `${roleColor}18` }]}>
            <Text style={[styles.badgeText, { color: roleColor }]}>{item.raisedByRole?.replace('ROLE_', '')}</Text>
          </View>
          <View style={[styles.badge, { backgroundColor: `${statusColor}18` }]}>
            <Text style={[styles.badgeText, { color: statusColor }]}>{item.status}</Text>
          </View>
        </View>

        {/* User Info */}
        <Text style={styles.userInfoText}>
          <Text style={styles.boldText}>{item.raisedByName}</Text> • {item.raisedByEmail}
        </Text>

        {/* Description */}
        <View style={styles.descriptionContainer}>
          <Text style={styles.descriptionText}>{item.description}</Text>
        </View>

        {/* Reply Section */}
        <View style={styles.replySection}>
          <View style={styles.replyLabelContainer}>
            <FontAwesome5 name="reply" size={12} color="#6366f1" style={{ marginRight: 6 }} />
            <Text style={styles.replyLabel}>Admin Reply</Text>
          </View>
          
          <TextInput
            style={styles.replyInput}
            multiline
            numberOfLines={3}
            placeholder="Type your reply to this ticket..."
            value={currentReplyText}
            onChangeText={(text) => setTicketReplyMap(prev => ({ ...prev, [item.id]: text }))}
          />

          <View style={styles.replyControls}>
            <View style={styles.pickerContainer}>
              <Picker
                selectedValue={currentStatus}
                onValueChange={(val) => setTicketStatusMap(prev => ({ ...prev, [item.id]: val }))}
                style={styles.picker}
              >
                <Picker.Item label="🟦 Open" value="OPEN" />
                <Picker.Item label="🟡 In Progress" value="IN_PROGRESS" />
                <Picker.Item label="✅ Resolved" value="RESOLVED" />
                <Picker.Item label="⬛ Closed" value="CLOSED" />
              </Picker>
            </View>

            <TouchableOpacity 
              style={[styles.updateButton, isUpdating && styles.updateButtonDisabled]}
              onPress={() => handleUpdateTicket(item.id)}
              disabled={isUpdating}
            >
              <FontAwesome5 name="reply" size={12} color="#fff" style={{ marginRight: 6 }} />
              <Text style={styles.updateButtonText}>
                {isUpdating ? 'Updating...' : 'Update Ticket'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  const openTicketsCount = tickets.filter(t => t.status === 'OPEN').length;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <FontAwesome5 name="headset" size={20} color="#1e293b" style={{ marginRight: 10 }} />
        <Text style={styles.title}>Support Tickets</Text>
        {openTicketsCount > 0 && (
          <View style={styles.openCountBadge}>
            <Text style={styles.openCountText}>{openTicketsCount}</Text>
          </View>
        )}
      </View>

      <Text style={styles.subtitle}>
        {tickets.length} total • {openTicketsCount} open
      </Text>

      {loading ? (
        <ActivityIndicator size="large" color="#4f46e5" style={styles.loader} />
      ) : (
        <FlatList
          data={tickets}
          keyExtractor={(item, index) => item.id?.toString() || index.toString()}
          renderItem={renderTicketItem}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <FontAwesome5 name="headset" size={48} color="#cbd5e1" style={{ marginBottom: 12, opacity: 0.5 }} />
              <Text style={styles.emptyText}>No support tickets yet.</Text>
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
    marginBottom: 4,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  openCountBadge: {
    backgroundColor: '#ef4444',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginLeft: 8,
  },
  openCountText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  subtitle: {
    fontSize: 14,
    color: '#64748b',
    marginBottom: 20,
  },
  loader: {
    marginTop: 32,
  },
  list: {
    paddingBottom: 20,
  },
  card: {
    backgroundColor: 'rgba(0,0,0,0.03)',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderLeftWidth: 4,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  metaText: {
    fontSize: 11,
    fontFamily: 'monospace',
    color: '#64748b',
    marginBottom: 4,
  },
  subjectText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  badgesRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 50,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  userInfoText: {
    fontSize: 13,
    color: '#64748b',
    marginBottom: 12,
  },
  boldText: {
    fontWeight: 'bold',
    color: '#1e293b',
  },
  descriptionContainer: {
    backgroundColor: 'rgba(0,0,0,0.04)',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  descriptionText: {
    fontSize: 14,
    color: '#475569',
    lineHeight: 22,
  },
  replySection: {
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    paddingTop: 16,
  },
  replyLabelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  replyLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  replyInput: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: '#1e293b',
    textAlignVertical: 'top',
    minHeight: 80,
    marginBottom: 12,
  },
  replyControls: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  pickerContainer: {
    flex: 1,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    overflow: 'hidden',
    height: 44,
    justifyContent: 'center',
  },
  picker: {
    height: 44,
  },
  updateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#4f46e5',
    height: 44,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  updateButtonDisabled: {
    opacity: 0.7,
  },
  updateButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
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

export default AdminSupportTicketsTab;
