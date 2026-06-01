import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, ScrollView, ActivityIndicator, Image, Alert } from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { apiV1 } from '../../api/config';

const AdminProfileTab = () => {

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [message, setMessage] = useState('');
  
  const [profile, setProfile] = useState({
    id: '',
    name: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    bio: '',
    role: '',
    profilePhotoUrl: ''
  });

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const res = await apiV1.get('/auth/me');
      if (res.data && res.data.data) {
        setProfile({
          id: res.data.data.id || '',
          name: res.data.data.name || '',
          email: res.data.data.email || '',
          phone: res.data.data.phone || '',
          address: res.data.data.address || '',
          city: res.data.data.city || '',
          state: res.data.data.state || '',
          pincode: res.data.data.pincode || '',
          bio: res.data.data.bio || '',
          role: res.data.data.role || '',
          profilePhotoUrl: res.data.data.profilePhotoUrl || ''
        });
      }
    } catch (err) {
      console.log('Error fetching profile', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage('');
    try {
      await apiV1.put('/auth/me', {
        name: profile.name,
        phone: profile.phone,
        address: profile.address,
        city: profile.city,
        state: profile.state,
        pincode: profile.pincode,
        bio: profile.bio
      });
      setMessage('Profile updated successfully!');
      setIsEditing(false);
    } catch (err: any) {
      setMessage(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handlePickImage = async () => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    
    if (permissionResult.granted === false) {
      Alert.alert("Permission Refused", "You've refused to allow this app to access your photos!");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled) {
      const selectedUri = result.assets[0].uri;
      // In a real scenario you would upload this to the backend via FormData
      // For now, we update the local state to show it instantly
      setProfile(prev => ({ ...prev, profilePhotoUrl: selectedUri }));
      
      try {
        const formData = new FormData();
        formData.append('file', {
          uri: selectedUri,
          name: 'profile-photo.jpg',
          type: 'image/jpeg',
        } as any);

        await apiV1.post('/upload/profile-photo', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        Alert.alert('Success', 'Profile photo updated!');
      } catch (err) {
        console.log('Photo upload failed', err);
        // Alert.alert('Upload Error', 'Failed to upload photo to server');
      }
    }
  };

  if (loading) {
    return <ActivityIndicator size="large" color="#4f46e5" style={{ marginTop: 50 }} />;
  }

  return (
    <ScrollView style={styles.container}>
      {/* Profile Hero Card */}
      <View style={styles.heroCard}>
        <TouchableOpacity style={styles.avatarContainer} onPress={handlePickImage} activeOpacity={0.8}>
          {profile.profilePhotoUrl ? (
            <Image source={{ uri: profile.profilePhotoUrl }} style={styles.avatarImage} />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <FontAwesome5 name="shield-alt" size={40} color="#4f46e5" />
            </View>
          )}
          <View style={styles.uploadBadge}>
            <FontAwesome5 name="camera" size={12} color="#fff" />
          </View>
        </TouchableOpacity>
        
        <Text style={styles.name}>{profile.name || 'Super Admin'}</Text>
        
        <View style={styles.badgeWrapper}>
          <FontAwesome5 name="shield-alt" size={10} color="#f59e0b" style={{ marginRight: 6 }} />
          <Text style={styles.badgeText}>PLATFORM OPERATIONS BOARD DIRECTOR</Text>
        </View>
        
        {message ? (
          <Text style={{ color: message.includes('success') ? '#10b981' : '#ef4444', marginTop: 10 }}>
            {message}
          </Text>
        ) : null}
      </View>

      {!isEditing ? (
        <View style={styles.cardsGrid}>
          {/* Admin Credentials Card */}
          <View style={styles.infoCard}>
            <View style={styles.cardHeader}>
              <FontAwesome5 name="info-circle" size={16} color="#4f46e5" />
              <Text style={styles.cardTitle}>Administrative Credentials</Text>
            </View>
            <View style={styles.cardContent}>
              <Text style={styles.infoText}><Text style={styles.boldText}>Registered Email:</Text> {profile.email}</Text>
              <Text style={styles.infoText}><Text style={styles.boldText}>Matched Phone:</Text> {profile.phone || 'N/A'}</Text>
              <Text style={styles.infoText}>
                <Text style={styles.boldText}>User ID Reference: </Text> 
                <Text style={styles.codeText}>{profile.id ? profile.id.substring(0, 8) + '...' : 'Unknown'}</Text>
              </Text>
              <Text style={styles.infoText}><Text style={styles.boldText}>Access Rights:</Text> Full Read-Write Board Operations</Text>
            </View>
          </View>

          {/* Control Guidelines Card */}
          <View style={styles.infoCard}>
            <View style={styles.cardHeader}>
              <FontAwesome5 name="shield-alt" size={16} color="#4f46e5" />
              <Text style={styles.cardTitle}>Control Guidelines</Text>
            </View>
            <View style={styles.cardContent}>
              <Text style={styles.descriptionText}>
                As an administrator, you hold complete access to platform transactions. You can approve transporter fleet registrations, suspend user accounts, consolidation bookings, and override delivery states.
              </Text>
              <TouchableOpacity style={styles.editButton} onPress={() => setIsEditing(true)}>
                <FontAwesome5 name="edit" size={12} color="#475569" style={{ marginRight: 6 }} />
                <Text style={styles.editButtonText}>Edit Profile Settings & Password</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      ) : (
        <View style={styles.formCard}>
          <Text style={styles.formSectionTitle}>Edit Profile Settings</Text>
          <View style={styles.form}>
            <Text style={styles.inputLabel}>Full Name *</Text>
            <TextInput style={styles.input} value={profile.name} onChangeText={(t) => setProfile({...profile, name: t})} />
            
            <Text style={styles.inputLabel}>Phone Number *</Text>
            <TextInput style={styles.input} value={profile.phone} onChangeText={(t) => setProfile({...profile, phone: t})} keyboardType="phone-pad" />
            
            <Text style={styles.inputLabel}>Street Address</Text>
            <TextInput style={styles.input} value={profile.address} onChangeText={(t) => setProfile({...profile, address: t})} />
            
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Text style={styles.inputLabel}>City</Text>
                <TextInput style={styles.input} value={profile.city} onChangeText={(t) => setProfile({...profile, city: t})} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.inputLabel}>State</Text>
                <TextInput style={styles.input} value={profile.state} onChangeText={(t) => setProfile({...profile, state: t})} />
              </View>
            </View>

            <Text style={styles.inputLabel}>Pincode</Text>
            <TextInput style={styles.input} value={profile.pincode} onChangeText={(t) => setProfile({...profile, pincode: t})} keyboardType="numeric" />
            
            <Text style={styles.inputLabel}>Bio</Text>
            <TextInput style={[styles.input, { height: 80, textAlignVertical: 'top' }]} value={profile.bio} onChangeText={(t) => setProfile({...profile, bio: t})} multiline />

            <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
              <TouchableOpacity style={[styles.primaryButton, { flex: 1 }]} onPress={handleSave} disabled={saving}>
                <Text style={styles.primaryButtonText}>{saving ? 'Saving...' : 'Save Changes'}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.secondaryButton, { flex: 1 }]} onPress={() => setIsEditing(false)}>
                <Text style={styles.secondaryButtonText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: '#f8fafc',
  },
  heroCard: {
    width: '100%',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
    marginBottom: 16,
    borderTopWidth: 3,
    borderTopColor: '#4f46e5',
  },
  avatarContainer: {
    width: 90,
    height: 90,
    borderRadius: 45,
    marginBottom: 16,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarPlaceholder: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: '#eef2ff',
    borderWidth: 2,
    borderColor: '#4f46e5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImage: {
    width: 90,
    height: 90,
    borderRadius: 45,
    borderWidth: 2,
    borderColor: '#4f46e5',
  },
  uploadBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#4f46e5',
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  name: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 8,
  },
  badgeWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fef3c7',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 50,
  },
  badgeText: {
    fontSize: 10,
    color: '#b45309',
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  cardsGrid: {
    gap: 16,
    marginBottom: 40,
  },
  infoCard: {
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1e293b',
    marginLeft: 8,
  },
  cardContent: {
    gap: 8,
  },
  infoText: {
    fontSize: 13,
    color: '#475569',
    lineHeight: 20,
  },
  boldText: {
    fontWeight: '700',
    color: '#1e293b',
  },
  codeText: {
    fontFamily: 'monospace',
    backgroundColor: '#4f46e5',
    color: '#fff',
    paddingHorizontal: 4,
    borderRadius: 4,
    fontSize: 12,
  },
  descriptionText: {
    fontSize: 13,
    color: '#64748b',
    lineHeight: 20,
    marginBottom: 12,
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f1f5f9',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    alignSelf: 'flex-start',
  },
  editButtonText: {
    color: '#475569',
    fontWeight: '600',
    fontSize: 13,
  },
  formCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 40,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  formSectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    paddingBottom: 12,
  },
  form: {
    width: '100%',
  },
  inputLabel: {
    fontSize: 13,
    color: '#475569',
    fontWeight: '600',
    marginBottom: 6,
  },
  input: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
    fontSize: 15,
    color: '#1e293b',
  },
  primaryButton: {
    backgroundColor: '#4f46e5',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  secondaryButton: {
    backgroundColor: '#f1f5f9',
    paddingVertical: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: '#475569',
    fontWeight: '600',
    fontSize: 14,
  },
});

export default AdminProfileTab;
