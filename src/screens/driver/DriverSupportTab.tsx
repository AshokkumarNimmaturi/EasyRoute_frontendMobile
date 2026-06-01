import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { Picker } from '@react-native-picker/picker';
import { apiV1 } from '../../api/config';
import { FontAwesome5 } from '@expo/vector-icons';

const DriverSupportTab = () => {
  const [loading, setLoading] = useState(true);
  const [tickets, setTickets] = useState<any[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const [category, setCategory] = useState('OTHER');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');

  useEffect(() => {
    fetchTickets();
  }, []);

  const fetchTickets = async () => {
    try {
      const response = await apiV1.get('/tickets/mine');
      setTickets(response.data?.data || []);
    } catch (error) {
      console.error('Error fetching tickets:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRaiseTicket = async () => {
    if (!subject.trim() || !description.trim()) {
      Alert.alert('Error', 'Subject and description are required.');
      return;
    }

    setSubmitting(true);
    try {
      await apiV1.post('/tickets', {
        subject,
        description,
        category,
      });
      Alert.alert('Success', 'Support ticket raised successfully!');
      setSubject('');
      setDescription('');
      setCategory('OTHER');
      fetchTickets();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || err.message || 'Failed to raise ticket');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#6366f1" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      
      {/* Raise Ticket Form */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <FontAwesome5 name="plus" size={16} color="#6366f1" />
          <Text style={styles.cardTitle}>Raise a Support Ticket</Text>
        </View>

        <Text style={styles.label}>Category</Text>
        <View style={styles.pickerWrapper}>
          <Picker selectedValue={category} onValueChange={setCategory} style={styles.picker}>
            <Picker.Item label="💳 Payment / Earnings" value="PAYMENT" />
            <Picker.Item label="📦 Shipment / Job Issue" value="SHIPMENT" />
            <Picker.Item label="🚛 Vehicle / Registration" value="VEHICLE" />
            <Picker.Item label="❓ Other" value="OTHER" />
          </Picker>
        </View>

        <Text style={styles.label}>Subject *</Text>
        <TextInput
          style={styles.input}
          placeholder="Brief description of your issue"
          value={subject}
          onChangeText={setSubject}
        />

        <Text style={styles.label}>Detailed Description *</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="Describe your issue in detail..."
          multiline
          numberOfLines={4}
          textAlignVertical="top"
          value={description}
          onChangeText={setDescription}
        />

        <TouchableOpacity style={styles.submitBtn} onPress={handleRaiseTicket} disabled={submitting}>
          {submitting ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <>
              <FontAwesome5 name="headset" size={14} color="#fff" style={{ marginRight: 8 }} />
              <Text style={styles.submitBtnText}>Submit Ticket</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {/* Ticket History */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <FontAwesome5 name="headset" size={16} color="#6366f1" />
          <Text style={styles.cardTitle}>My Tickets ({tickets.length})</Text>
        </View>

        {tickets.length === 0 ? (
          <View style={styles.emptyContainer}>
            <FontAwesome5 name="headset" size={32} color="#cbd5e1" style={{ marginBottom: 12 }} />
            <Text style={styles.emptyText}>No tickets raised yet.</Text>
            <Text style={styles.emptySubText}>Use the form above to get help.</Text>
          </View>
        ) : (
          tickets.map(ticket => {
            let statusColor = '#6b7280';
            let statusLabel = ticket.status;

            if (ticket.status === 'OPEN') { statusColor = '#3b82f6'; statusLabel = 'Open'; }
            else if (ticket.status === 'IN_PROGRESS') { statusColor = '#f59e0b'; statusLabel = 'In Progress'; }
            else if (ticket.status === 'RESOLVED') { statusColor = '#10b981'; statusLabel = 'Resolved'; }
            else if (ticket.status === 'CLOSED') { statusColor = '#6b7280'; statusLabel = 'Closed'; }

            return (
              <View key={ticket.id} style={[styles.ticketItem, { borderLeftColor: statusColor }]}>
                <View style={styles.ticketHeaderRow}>
                  <View>
                    <Text style={styles.ticketId}>#{ticket.id?.substring(0, 8)} • {ticket.category}</Text>
                    <Text style={styles.ticketSubject}>{ticket.subject}</Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: `${statusColor}15` }]}>
                    <Text style={[styles.statusText, { color: statusColor }]}>{statusLabel}</Text>
                  </View>
                </View>

                {ticket.adminReply && (
                  <View style={styles.adminReplyBox}>
                    <Text style={styles.adminReplyLabel}><FontAwesome5 name="reply" size={10} /> Admin Reply</Text>
                    <Text style={styles.adminReplyText}>{ticket.adminReply}</Text>
                  </View>
                )}
              </View>
            );
          })
        )}
      </View>

    </ScrollView>
  );
};

const styles = StyleSheet.create({
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  container: { flex: 1, backgroundColor: '#f8fafc' },
  content: { padding: 16, paddingBottom: 40 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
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
    alignItems: 'center',
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    paddingBottom: 12,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1e293b',
    marginLeft: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
    marginBottom: 6,
  },
  pickerWrapper: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    overflow: 'hidden',
    height: 44,
    justifyContent: 'center',
    marginBottom: 16,
  },
  picker: {
    height: 44,
  },
  input: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 14,
    color: '#1e293b',
    marginBottom: 16,
    minHeight: 44,
  },
  textArea: {
    paddingVertical: 12,
    minHeight: 100,
  },
  submitBtn: {
    flexDirection: 'row',
    backgroundColor: '#4f46e5',
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitBtnText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  emptyText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#64748b',
    marginBottom: 4,
  },
  emptySubText: {
    fontSize: 12,
    color: '#94a3b8',
  },
  ticketItem: {
    borderLeftWidth: 4,
    backgroundColor: '#f8fafc',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  ticketHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  ticketId: {
    fontSize: 11,
    fontFamily: 'monospace',
    color: '#64748b',
    marginBottom: 4,
  },
  ticketSubject: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1e293b',
    maxWidth: 220,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusText: {
    fontSize: 11,
    fontWeight: 'bold',
  },
  adminReplyBox: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
  },
  adminReplyLabel: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#6366f1',
    marginBottom: 4,
  },
  adminReplyText: {
    fontSize: 13,
    color: '#334155',
    lineHeight: 18,
  },
});

export default DriverSupportTab;
