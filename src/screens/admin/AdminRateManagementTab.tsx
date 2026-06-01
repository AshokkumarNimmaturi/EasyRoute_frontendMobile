import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import { apiV1 } from '../../api/config';

const AdminRateManagementTab = () => {
  const [globalRates, setGlobalRates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  useEffect(() => {
    fetchRates();
  }, []);

  const fetchRates = async () => {
    try {
      const res = await apiV1.get('/rates/global');
      setGlobalRates(res.data || []);
    } catch (error) {
      console.error('Error fetching rates:', error);
      Alert.alert('Error', 'Failed to load rate configurations.');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateRate = async (rateId: string, rate: any) => {
    setActionLoadingId(rateId);
    try {
      await apiV1.put(`/rates/${rateId}`, rate);
      Alert.alert('Success', 'Rate card updated successfully');
      fetchRates(); // Refresh to ensure data is in sync
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || err.message || 'Failed to update rate card');
    } finally {
      setActionLoadingId(null);
    }
  };

  const updateRateField = (rateId: string, field: string, value: string) => {
    const newRates = [...globalRates];
    const idx = newRates.findIndex(r => r.id === rateId);
    if (idx !== -1) {
      newRates[idx][field] = value ? parseFloat(value) || 0 : 0;
      setGlobalRates(newRates);
    }
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#4f46e5" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <FontAwesome5 name="dollar-sign" size={20} color="#1e293b" style={{ marginRight: 10 }} />
        <Text style={styles.title}>Global Rate & Revenue Split</Text>
      </View>

      <View style={styles.cardsContainer}>
        {globalRates.length === 0 ? (
          <Text style={styles.emptyText}>No global rates configured.</Text>
        ) : (
          globalRates.map((rate) => (
            <View key={rate.id} style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.cardTitle}>{rate.name} <Text style={styles.cardRole}>({rate.targetRole})</Text></Text>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>Base Fare (₹)</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="numeric"
                  value={rate.baseFare?.toString() || '0'}
                  onChangeText={(text) => updateRateField(rate.id, 'baseFare', text)}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>Commission Percentage (%)</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="numeric"
                  value={rate.commissionPercentage?.toString() || '0'}
                  onChangeText={(text) => updateRateField(rate.id, 'commissionPercentage', text)}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>Fixed Fee (₹)</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="numeric"
                  value={rate.fixedFee?.toString() || '0'}
                  onChangeText={(text) => updateRateField(rate.id, 'fixedFee', text)}
                />
              </View>

              <TouchableOpacity
                style={[styles.updateButton, actionLoadingId === rate.id && styles.updateButtonDisabled]}
                onPress={() => handleUpdateRate(rate.id, rate)}
                disabled={actionLoadingId === rate.id}
              >
                <Text style={styles.updateButtonText}>
                  {actionLoadingId === rate.id ? 'Saving...' : 'Update Rate Config'}
                </Text>
              </TouchableOpacity>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
    padding: 16,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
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
  cardsContainer: {
    paddingBottom: 40,
  },
  emptyText: {
    color: '#64748b',
    fontSize: 14,
    fontStyle: 'italic',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  cardHeader: {
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    paddingBottom: 10,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#4f46e5',
  },
  cardRole: {
    fontSize: 14,
    color: '#64748b',
    fontWeight: 'normal',
  },
  formGroup: {
    marginBottom: 12,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: '#1e293b',
    backgroundColor: '#f8fafc',
  },
  updateButton: {
    backgroundColor: '#4f46e5',
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  updateButtonDisabled: {
    backgroundColor: '#818cf8',
  },
  updateButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
  },
});

export default AdminRateManagementTab;
