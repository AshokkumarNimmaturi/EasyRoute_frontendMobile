import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, TextInput, TouchableOpacity, Alert, Switch } from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import { Picker } from '@react-native-picker/picker';
import { apiV1 } from '../../api/config';

const AdminVersionControlTab = () => {
  const [versions, setVersions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  // New Version Form State
  const [platform, setPlatform] = useState('WEB');
  const [versionNumber, setVersionNumber] = useState('');
  const [apiVersion, setApiVersion] = useState('V2');
  const [status, setStatus] = useState('ACTIVE');
  const [isMandatoryUpdate, setIsMandatoryUpdate] = useState(false);

  useEffect(() => {
    fetchVersions();
  }, []);

  const fetchVersions = async () => {
    setLoading(true);
    try {
      const res = await apiV1.get('/admin/versions');
      setVersions(res.data || []);
    } catch (error) {
      console.error('Error fetching versions:', error);
      Alert.alert('Error', 'Failed to load app versions.');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (id: string, newStatus: string) => {
    setActionLoading(true);
    try {
      await apiV1.put(`/admin/versions/${id}/status?status=${newStatus}`);
      Alert.alert('Success', `Version status updated to ${newStatus}`);
      fetchVersions();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || err.message || 'Failed to update version status');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCreateVersion = async () => {
    if (!versionNumber) {
      Alert.alert('Error', 'Version Number is required');
      return;
    }
    setActionLoading(true);
    try {
      await apiV1.post('/admin/versions', {
        platform,
        versionNumber,
        apiVersion,
        status,
        isMandatoryUpdate
      });
      Alert.alert('Success', 'New App Version created successfully');
      setVersionNumber('');
      setPlatform('WEB');
      setApiVersion('V2');
      setStatus('ACTIVE');
      setIsMandatoryUpdate(false);
      fetchVersions();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || err.message || 'Failed to create app version');
    } finally {
      setActionLoading(false);
    }
  };

  const renderVersionItem = ({ item }: { item: any }) => {
    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.platformBadge}>
            <Text style={styles.platformText}>{item.platform}</Text>
          </View>
          <Text style={styles.versionNum}>{item.versionNumber}</Text>
        </View>

        <View style={styles.cardBody}>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Target API:</Text>
            <View style={[styles.badge, item.apiVersion === 'V2' ? styles.badgeSuccess : styles.badgeWarning]}>
              <Text style={[styles.badgeText, item.apiVersion === 'V2' ? styles.textSuccess : styles.textWarning]}>
                {item.apiVersion}
              </Text>
            </View>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Update Type:</Text>
            <Text style={styles.detailValue}>{item.isMandatoryUpdate ? 'Mandatory' : 'Optional'}</Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Status:</Text>
            <View style={[styles.badge, item.status === 'ACTIVE' ? styles.badgeSuccess : styles.badgeDanger]}>
              <Text style={[styles.badgeText, item.status === 'ACTIVE' ? styles.textSuccess : styles.textDanger]}>
                {item.status}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.actionRow}>
          {item.status === 'ACTIVE' ? (
            <TouchableOpacity 
              style={[styles.actionButton, styles.btnDanger]} 
              onPress={() => handleUpdateStatus(item.id, 'DEPRECATED')}
              disabled={actionLoading}
            >
              <Text style={styles.btnDangerText}>Deprecate Version</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity 
              style={[styles.actionButton, styles.btnSecondary]} 
              onPress={() => handleUpdateStatus(item.id, 'ACTIVE')}
              disabled={actionLoading}
            >
              <Text style={styles.btnSecondaryText}>Reactivate Version</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  };

  const ListHeaderComponent = () => (
    <View style={styles.formContainer}>
      <Text style={styles.formSectionTitle}>Register New Release</Text>
      
      <View style={styles.formRow}>
        <View style={styles.formGroup}>
          <Text style={styles.inputLabel}>Platform</Text>
          <View style={styles.pickerWrapper}>
            <Picker selectedValue={platform} onValueChange={setPlatform} style={styles.picker}>
              <Picker.Item label="WEB" value="WEB" />
              <Picker.Item label="ANDROID" value="ANDROID" />
              <Picker.Item label="IOS" value="IOS" />
            </Picker>
          </View>
        </View>
        
        <View style={styles.formGroup}>
          <Text style={styles.inputLabel}>Target API</Text>
          <View style={styles.pickerWrapper}>
            <Picker selectedValue={apiVersion} onValueChange={setApiVersion} style={styles.picker}>
              <Picker.Item label="V1" value="V1" />
              <Picker.Item label="V2" value="V2" />
            </Picker>
          </View>
        </View>
      </View>

      <View style={styles.formRow}>
        <View style={styles.formGroup}>
          <Text style={styles.inputLabel}>Release Status</Text>
          <View style={styles.pickerWrapper}>
            <Picker selectedValue={status} onValueChange={setStatus} style={styles.picker}>
              <Picker.Item label="ACTIVE" value="ACTIVE" />
              <Picker.Item label="DEPRECATED" value="DEPRECATED" />
            </Picker>
          </View>
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.inputLabel}>Version Number</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. 1.0.4"
            value={versionNumber}
            onChangeText={setVersionNumber}
          />
        </View>
      </View>

      <View style={styles.switchRow}>
        <Text style={styles.inputLabel}>Force Mandatory Update</Text>
        <Switch
          value={isMandatoryUpdate}
          onValueChange={setIsMandatoryUpdate}
          trackColor={{ false: '#cbd5e1', true: '#818cf8' }}
          thumbColor={isMandatoryUpdate ? '#4f46e5' : '#f8fafc'}
        />
      </View>

      <TouchableOpacity 
        style={[styles.primaryButton, actionLoading && styles.primaryButtonDisabled]} 
        onPress={handleCreateVersion}
        disabled={actionLoading}
      >
        <Text style={styles.primaryButtonText}>{actionLoading ? 'Saving...' : 'Register Release'}</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <FontAwesome5 name="code-branch" size={20} color="#1e293b" style={{ marginRight: 10 }} />
        <View>
          <Text style={styles.title}>Version Control Matrix</Text>
          <Text style={styles.subtitle}>Manage API assignments for mobile clients.</Text>
        </View>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#4f46e5" style={styles.loader} />
      ) : (
        <FlatList
          data={versions}
          keyExtractor={(item, index) => item.id?.toString() || index.toString()}
          renderItem={renderVersionItem}
          ListHeaderComponent={ListHeaderComponent}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>No version records found.</Text>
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
  subtitle: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  loader: {
    marginTop: 32,
  },
  list: {
    paddingBottom: 20,
  },
  formContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  formSectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#4f46e5',
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    paddingBottom: 8,
  },
  formRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  formGroup: {
    flex: 1,
  },
  inputLabel: {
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
    height: 44,
    fontSize: 14,
    color: '#1e293b',
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    marginTop: 8,
  },
  primaryButton: {
    backgroundColor: '#4f46e5',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  primaryButtonDisabled: {
    opacity: 0.7,
  },
  primaryButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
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
    alignItems: 'center',
    marginBottom: 12,
  },
  platformBadge: {
    backgroundColor: '#1e293b',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    marginRight: 10,
  },
  platformText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: 'bold',
  },
  versionNum: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  cardBody: {
    marginBottom: 12,
    gap: 8,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  detailLabel: {
    fontSize: 13,
    color: '#64748b',
  },
  detailValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: 'bold',
  },
  badgeSuccess: { backgroundColor: '#dcfce7' },
  textSuccess: { color: '#166534' },
  badgeWarning: { backgroundColor: '#fef3c7' },
  textWarning: { color: '#b45309' },
  badgeDanger: { backgroundColor: '#fee2e2' },
  textDanger: { color: '#991b1b' },
  actionRow: {
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    paddingTop: 12,
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  actionButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    alignItems: 'center',
  },
  btnDanger: {
    backgroundColor: '#fee2e2',
  },
  btnDangerText: {
    color: '#dc2626',
    fontWeight: 'bold',
    fontSize: 13,
  },
  btnSecondary: {
    backgroundColor: '#f1f5f9',
  },
  btnSecondaryText: {
    color: '#475569',
    fontWeight: 'bold',
    fontSize: 13,
  },
  emptyContainer: {
    alignItems: 'center',
    padding: 20,
  },
  emptyText: {
    color: '#64748b',
    fontSize: 14,
  },
});

export default AdminVersionControlTab;
