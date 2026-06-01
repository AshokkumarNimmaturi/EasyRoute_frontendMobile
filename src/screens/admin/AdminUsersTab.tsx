import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Alert, Modal, TextInput } from 'react-native';
import { apiV1 } from '../../api/config';

const AdminUsersTab = () => {
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [users, setUsers] = useState<any[]>([]);
  
  const [modalVisible, setModalVisible] = useState(false);
  const [suspendReason, setSuspendReason] = useState('');
  const [selectedUser, setSelectedUser] = useState<any>(null);

  const fetchUsers = async () => {
    try {
      const response = await apiV1.get('/admin/users');
      setUsers(response.data.data || []);
    } catch (error: any) {
      setUsers([]);
      Alert.alert('Fetch Error', error.response?.data?.message || error.message || 'Failed to fetch users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleSuspendToggle = (userId: string, currentlyActive: boolean) => {
    if (currentlyActive) {
      // User is active, we want to suspend. Open modal to ask for reason.
      setSelectedUser({ id: userId, active: currentlyActive });
      setSuspendReason('');
      setModalVisible(true);
    } else {
      // User is suspended, we want to reinstate. No reason needed from user.
      Alert.alert(
        'Confirm Reinstate',
        'Are you sure you want to reinstate this user?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Reinstate',
            style: 'default',
            onPress: () => confirmAction(userId, false, 'Reinstated by Admin via Mobile')
          }
        ]
      );
    }
  };

  const confirmAction = async (userId: string, suspend: boolean, reason: string) => {
    try {
      setActionLoading(true);
      await apiV1.put(`/admin/users/${userId}/suspend`, { suspend, reason });
      Alert.alert('Success', `User successfully ${suspend ? 'suspended' : 'reinstated'}.`);
      setModalVisible(false);
      fetchUsers();
    } catch (error: any) {
      const msg = error.response?.data?.message || error.message || 'Operation failed';
      Alert.alert('Error', msg);
    } finally {
      setActionLoading(false);
    }
  };

  const handleSubmitSuspend = () => {
    if (!suspendReason.trim()) {
      Alert.alert('Error', 'Please provide a suspension reason.');
      return;
    }
    confirmAction(selectedUser.id, true, suspendReason.trim());
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#6366f1" />
        <Text style={styles.loadingText}>Loading users...</Text>
      </View>
    );
  }

  return (
    <View style={styles.tabContent}>
      <Text style={styles.sectionTitle}>User Manager</Text>
      <FlatList
        data={users}
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <View style={styles.listItemCard}>
            <View style={styles.listHeader}>
              <Text style={styles.listTitle}>{item.name}</Text>
              <View style={[styles.badge, item.active ? styles.badgeActive : styles.badgeInactive]}>
                <Text style={[styles.badgeText, item.active ? styles.badgeTextActive : styles.badgeTextInactive]}>
                  {item.active ? 'Active' : 'Suspended'}
                </Text>
              </View>
            </View>
            <Text style={styles.listSubtitle}>{item.email}</Text>
            <Text style={styles.listDetail}>Role: {item.role}</Text>
            <View style={styles.actionRow}>
              <TouchableOpacity 
                style={[styles.actionBtn, item.active ? styles.btnDanger : styles.btnSecondary]}
                onPress={() => handleSuspendToggle(item.id, item.active)}
              >
                <Text style={[item.active ? styles.btnDangerText : styles.btnSecondaryText]}>
                  {item.active ? 'Suspend' : 'Reinstate'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
        ListEmptyComponent={
          <View style={{ padding: 20, alignItems: 'center' }}>
            <Text style={{ color: '#64748b' }}>No users found.</Text>
          </View>
        }
      />

      <Modal
        visible={modalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <Text style={styles.modalTitle}>Suspend User</Text>
            <Text style={styles.modalSubtitle}>Please provide a reason for suspending this user.</Text>
            
            <TextInput
              style={styles.modalInput}
              placeholder="Reason for suspension..."
              placeholderTextColor="#94a3b8"
              value={suspendReason}
              onChangeText={setSuspendReason}
              multiline
            />

            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setModalVisible(false)} disabled={actionLoading}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalSubmitBtn} onPress={handleSubmitSuspend} disabled={actionLoading}>
                {actionLoading ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={styles.modalSubmitText}>Suspend User</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  listTitle: { fontSize: 16, fontWeight: '600', color: '#1e293b' },
  listSubtitle: { fontSize: 14, color: '#64748b', marginBottom: 4 },
  listDetail: { fontSize: 13, color: '#94a3b8' },
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 },
  badgeActive: { backgroundColor: '#dcfce7' },
  badgeInactive: { backgroundColor: '#fee2e2' },
  badgeText: { fontSize: 12, fontWeight: '600' },
  badgeTextActive: { color: '#166534' },
  badgeTextInactive: { color: '#991b1b' },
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
  btnDanger: {
    backgroundColor: '#ef4444',
    borderWidth: 1,
    borderColor: '#ef4444',
  },
  btnDangerText: { 
    color: '#ffffff', 
    fontSize: 13, 
    fontWeight: '600' 
  },
  btnSecondary: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#cbd5e1',
  },
  btnSecondaryText: { 
    color: '#475569', 
    fontSize: 13, 
    fontWeight: '600' 
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    backgroundColor: '#fff',
    width: '85%',
    borderRadius: 16,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 8,
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#64748b',
    marginBottom: 20,
  },
  modalInput: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 8,
    padding: 12,
    minHeight: 100,
    textAlignVertical: 'top',
    color: '#1e293b',
    marginBottom: 24,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  modalCancelBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    justifyContent: 'center',
  },
  modalCancelText: {
    color: '#64748b',
    fontWeight: '600',
  },
  modalSubmitBtn: {
    backgroundColor: '#ef4444',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    justifyContent: 'center',
  },
  modalSubmitText: {
    color: '#fff',
    fontWeight: '600',
  },
});

export default AdminUsersTab;
