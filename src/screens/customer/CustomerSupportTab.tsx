import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { apiV1 } from '../../api/config';
import { styles } from './CustomerStyles';

export default function CustomerSupportTab() {
  const [supportIssue, setSupportIssue] = useState('');
  const [supportLoading, setSupportLoading] = useState(false);

  const handleContactSupport = async () => {
    if (!supportIssue) {
      Alert.alert('Error', 'Please describe your issue');
      return;
    }
    setSupportLoading(true);
    try {
      await apiV1.post('/tickets', { message: supportIssue });
      Alert.alert('Success', 'Support ticket submitted!');
      setSupportIssue('');
    } catch (error) {
      Alert.alert('Error', 'Failed to submit ticket');
    } finally {
      setSupportLoading(false);
    }
  };

  return (
    <View style={styles.formContainer}>
      <Text style={styles.formTitle}>Contact Support</Text>
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>How can we help you?</Text>
        <TextInput 
          style={[styles.input, { height: 120, textAlignVertical: 'top' }]} 
          placeholder="Describe your issue in detail..." 
          value={supportIssue} 
          onChangeText={setSupportIssue} 
          placeholderTextColor="#94A3B8"
          multiline 
        />
      </View>
      <TouchableOpacity style={styles.primaryButton} onPress={handleContactSupport} disabled={supportLoading}>
        {supportLoading ? <ActivityIndicator color="#FFF" /> : <Text style={styles.primaryButtonText}>Submit Ticket</Text>}
      </TouchableOpacity>
    </View>
  );
}
