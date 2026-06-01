import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, Alert, ScrollView } from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import { api } from '../api/config';
import { Picker } from '@react-native-picker/picker'; // Optional if they have it, but standard Picker might not be installed.

export const RegisterScreen = ({ navigation }: any) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  
  const [roles, setRoles] = useState<string[]>([]);
  const [selectedRole, setSelectedRole] = useState('CUSTOMER');

  // Driver specifics
  const [truckTypes, setTruckTypes] = useState<string[]>([]);
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [truckType, setTruckType] = useState('');
  const [capacityTons, setCapacityTons] = useState('');

  const [loading, setLoading] = useState(false);
  const [metadataLoading, setMetadataLoading] = useState(true);

  useEffect(() => {
    const fetchMetadata = async () => {
      try {
        const roleRes = await api.get('/metadata/roles');
        const truckRes = await api.get('/metadata/truck-types');
        
        setRoles(roleRes.data);
        
        setTruckTypes(truckRes.data);
        if (truckRes.data.length > 0) setTruckType(truckRes.data[0]);
      } catch (err) {
        console.error('Failed to fetch metadata', err);
      } finally {
        setMetadataLoading(false);
      }
    };
    fetchMetadata();
  }, []);

  const handleRegister = async () => {
    if (!name || !email || !password || !phone) {
      Alert.alert('Error', 'Please fill in all basic fields');
      return;
    }

    setLoading(true);
    try {
      const payload: any = {
        name,
        email,
        phone,
        password,
        role: selectedRole
      };

      if (selectedRole === 'DRIVER') {
        payload.vehicleDetails = {
          registrationNumber,
          truckType,
          capacityTons: parseFloat(capacityTons) || 0,
          rcDocumentUrl: 'mobile_placeholder_rc',
          licenseUrl: 'mobile_placeholder_lic'
        };
      }

      // Force V1 endpoint for auth
      await api.post('http://10.0.2.2:8080/api/v1/auth/register', payload);
      Alert.alert('Success', 'Registration successful! Please login.', [
        { text: 'OK', onPress: () => navigation.navigate('Login') }
      ]);
    } catch (error: any) {
      const errorMsg = error.response?.data?.message || error.message || 'Registration failed';
      Alert.alert('Error', errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <Text style={styles.title}>Create Account</Text>
      <Text style={styles.subtitle}>Join the EasyRoute Platform</Text>

      {metadataLoading ? (
        <ActivityIndicator color="hsl(250, 75%, 55%)" />
      ) : (
        <View style={styles.form}>
          <TextInput style={styles.input} placeholder="Full Name" placeholderTextColor="#999" value={name} onChangeText={setName} />
          <TextInput style={styles.input} placeholder="Email address" placeholderTextColor="#999" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
          <TextInput style={styles.input} placeholder="Phone Number" placeholderTextColor="#999" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
          
          <Text style={styles.label}>Select Role (from Backend):</Text>
          <View style={styles.pickerContainer}>
            {roles.map((r) => (
              <TouchableOpacity key={r} style={[styles.roleChip, selectedRole === r && styles.roleChipActive]} onPress={() => setSelectedRole(r)}>
                <Text style={[styles.roleChipText, selectedRole === r && styles.roleChipTextActive]}>
                  {r.replace('ROLE_', '').charAt(0).toUpperCase() + r.replace('ROLE_', '').slice(1).toLowerCase()}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {(selectedRole === 'DRIVER' || selectedRole === 'ROLE_DRIVER') && (
            <View style={styles.driverSection}>
              <Text style={styles.sectionTitle}>Vehicle Details</Text>
              <TextInput style={styles.input} placeholder="Registration No. (e.g. MH12AB1234)" placeholderTextColor="#999" value={registrationNumber} onChangeText={setRegistrationNumber} />
              
              <Text style={styles.label}>Truck Type (from Backend):</Text>
              <View style={styles.pickerContainer}>
                {truckTypes.map((t) => (
                  <TouchableOpacity key={t} style={[styles.roleChip, truckType === t && styles.roleChipActive]} onPress={() => setTruckType(t)}>
                    <Text style={[styles.roleChipText, truckType === t && styles.roleChipTextActive]}>{t}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <TextInput style={styles.input} placeholder="Capacity (Tons)" placeholderTextColor="#999" value={capacityTons} onChangeText={setCapacityTons} keyboardType="numeric" />
            </View>
          )}

          <View style={styles.passwordContainer}>
            <TextInput 
              style={styles.passwordInput} 
              placeholder="Password" 
              placeholderTextColor="#999" 
              secureTextEntry={!showPassword} 
              value={password} 
              onChangeText={setPassword} 
              returnKeyType="go"
              onSubmitEditing={handleRegister}
            />
            <TouchableOpacity 
              style={styles.eyeIcon} 
              onPress={() => setShowPassword(!showPassword)}
            >
              <FontAwesome5 name={showPassword ? 'eye-slash' : 'eye'} size={18} color="#999" />
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.button} onPress={handleRegister} disabled={loading}>
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Sign Up</Text>}
          </TouchableOpacity>

          <TouchableOpacity style={styles.loginLink} onPress={() => navigation.navigate('Login')}>
            <Text style={styles.loginText}>Already have an account? <Text style={styles.loginBold}>Sign In</Text></Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'hsl(210, 20%, 98%)' },
  contentContainer: { paddingHorizontal: 24, paddingVertical: 40, justifyContent: 'center' },
  title: { fontSize: 36, fontWeight: '800', color: 'hsl(250, 75%, 55%)', marginBottom: 8, textAlign: 'center' },
  subtitle: { fontSize: 16, color: '#64748B', marginBottom: 32, textAlign: 'center' },
  form: { marginBottom: 24 },
  label: { fontSize: 14, color: '#64748B', marginBottom: 8, fontWeight: '600' },
  input: { backgroundColor: '#FFFFFF', color: '#334155', borderRadius: 12, padding: 16, marginBottom: 16, fontSize: 16, borderWidth: 1, borderColor: '#E2E8F0', shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2, elevation: 2 },
  passwordContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0', marginBottom: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2, elevation: 2 },
  passwordInput: { flex: 1, color: '#334155', padding: 16, fontSize: 16 },
  eyeIcon: { padding: 16 },
  pickerContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20 },
  roleChip: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E2E8F0' },
  roleChipActive: { backgroundColor: 'hsl(250, 75%, 55%)', borderColor: 'hsl(250, 75%, 55%)' },
  roleChipText: { color: '#64748B', fontWeight: '600' },
  roleChipTextActive: { color: '#FFFFFF', fontWeight: '700' },
  driverSection: { backgroundColor: 'hsla(250, 75%, 55%, 0.03)', padding: 16, borderRadius: 12, marginBottom: 16, borderWidth: 1, borderColor: 'hsla(250, 75%, 55%, 0.1)' },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: 'hsl(250, 75%, 55%)', marginBottom: 12 },
  button: { backgroundColor: 'hsl(250, 75%, 55%)', borderRadius: 12, paddingVertical: 16, alignItems: 'center', shadowColor: 'hsl(250, 75%, 55%)', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 5, marginTop: 8 },
  buttonText: { color: '#fff', fontSize: 18, fontWeight: '700' },
  loginLink: { marginTop: 24, alignItems: 'center' },
  loginText: { color: '#64748B', fontSize: 15 },
  loginBold: { color: 'hsl(250, 75%, 55%)', fontWeight: '700' }
});
