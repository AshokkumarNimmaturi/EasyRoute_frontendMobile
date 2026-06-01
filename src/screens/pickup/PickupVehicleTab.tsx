import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity,
  ActivityIndicator, Alert, Linking, Switch, Modal
} from 'react-native';
import { Picker } from '@react-native-picker/picker';
import { apiV1 } from '../../api/config';
import { FontAwesome5 } from '@expo/vector-icons';
import { STATES, CITIES_BY_STATE, LOCATIONS_BY_CITY } from '../../utils/locations';

const ACCENT = '#10b981';
const ACCENT_LIGHT = '#ecfdf5';

const PickupVehicleTab = () => {
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<any | null>(null);
  const [locationTarget, setLocationTarget] = useState<any | null>(null);

  // ── Add / Edit Form State ────────────────────────────────────────────────────
  const [regNum, setRegNum] = useState('');
  const [capacityKg, setCapacityKg] = useState('');
  const [rcUrl, setRcUrl] = useState('');
  const [licenseUrl, setLicenseUrl] = useState('');
  const [rateAccepted, setRateAccepted] = useState(false);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [selectedState, setSelectedState] = useState('');
  const [selectedCity, setSelectedCity] = useState('');
  const [selectedLocation, setSelectedLocation] = useState('');

  useEffect(() => { fetchVehicles(); }, []);

  const fetchVehicles = async () => {
    try {
      const res = await apiV1.get('/trucks/mine');
      setVehicles(res.data?.data || []);
    } catch { setVehicles([]); }
    finally { setLoading(false); }
  };

  const resetForm = () => {
    setRegNum(''); setCapacityKg('');
    setRcUrl(''); setLicenseUrl('');
    setRateAccepted(false); setPrivacyAccepted(false);
    setSelectedState(''); setSelectedCity(''); setSelectedLocation('');
  };

  const handleRegisterVehicle = async () => {
    if (!regNum || !rcUrl || !licenseUrl || !rateAccepted || !privacyAccepted) {
      Alert.alert('Missing Fields', 'Please fill all required fields and accept both policies.');
      return;
    }
    if (!selectedState || !selectedCity || !selectedLocation) {
      Alert.alert('Location Required', 'Please select your complete operating location.');
      return;
    }
    const kgs = parseFloat(capacityKg);
    if (!kgs || kgs > 15) {
      Alert.alert('Invalid Capacity', 'Pickup bikes must have a max capacity of 15 kg.');
      return;
    }
    setSubmitting(true);
    try {
      await apiV1.post('/bikes/register', {
        registrationNumber: regNum,
        capacityKgs: kgs,
        rcDocumentUrl: rcUrl,
        licenseUrl,
        rateCardAccepted: rateAccepted,
        currentRouteArea: `${selectedLocation}, ${selectedCity}, ${selectedState}`,
      });
      Alert.alert('Success', 'Vehicle registered! Awaiting admin approval.');
      resetForm();
      setShowAddForm(false);
      fetchVehicles();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Registration failed');
    } finally { setSubmitting(false); }
  };

  const handleUpdateVehicle = async () => {
    if (!editingVehicle) return;
    setSubmitting(true);
    try {
      await apiV1.put(`/trucks/${editingVehicle.id}`, {
        capacityTons: parseFloat(capacityKg) / 1000 || undefined,
        rcDocumentUrl: rcUrl || editingVehicle.rcDocumentUrl,
        licenseUrl: licenseUrl || editingVehicle.licenseUrl,
      });
      Alert.alert('Success', 'Vehicle details updated!');
      setEditingVehicle(null);
      fetchVehicles();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Update failed');
    } finally { setSubmitting(false); }
  };

  const handleUpdateLocation = async () => {
    if (!locationTarget) return;
    if (!selectedState || !selectedCity || !selectedLocation) {
      Alert.alert('Error', 'Please select your complete operating location');
      return;
    }
    setSubmitting(true);
    try {
      await apiV1.put(`/trucks/${locationTarget.id}`, {
        currentRouteArea: `${selectedLocation}, ${selectedCity}, ${selectedState}`,
      });
      Alert.alert('Success', 'Location updated!');
      setLocationTarget(null);
      setSelectedState(''); setSelectedCity(''); setSelectedLocation('');
      fetchVehicles();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Location update failed');
    } finally { setSubmitting(false); }
  };

  const handleToggleAvailability = async (vehicle: any) => {
    try {
      await apiV1.put(`/trucks/${vehicle.id}/availability`);
      fetchVehicles();
    } catch { Alert.alert('Error', 'Failed to toggle availability'); }
  };

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color={ACCENT} /></View>;
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>

      {/* ── Vehicle List ──────────────────────────────────────────────── */}
      {vehicles.map((v) => {
        const capacityDisplay = v.capacityKg
          ? `${v.capacityKg} kg`
          : v.capacityTons
          ? `${(v.capacityTons * 1000).toFixed(0)} kg`
          : '—';

        return (
          <View key={v.id} style={styles.vehicleCard}>
            <View style={styles.cardTopRow}>
              <View style={styles.regRow}>
                <FontAwesome5 name="motorcycle" size={16} color={ACCENT} style={{ marginRight: 8 }} />
                <Text style={styles.regNumber}>{v.registrationNumber}</Text>
              </View>
              <View style={[styles.statusBadge, { backgroundColor: v.verified ? '#dcfce7' : '#fef3c7' }]}>
                <Text style={[styles.statusText, { color: v.verified ? '#166534' : '#b45309' }]}>
                  {v.verified ? 'Approved' : 'Pending'}
                </Text>
              </View>
            </View>

            <Text style={styles.vehicleMeta}>2-Wheeler · {capacityDisplay} capacity</Text>

            <View style={styles.locationRow}>
              <FontAwesome5 name="map-marker-alt" size={11} color={ACCENT} />
              <Text style={styles.locationText}>{v.currentRouteArea || 'No location set'}</Text>
            </View>



            <View style={styles.docRow}>
              {v.rcDocumentUrl ? (
                <TouchableOpacity style={styles.docBtn} onPress={() => Linking.openURL(v.rcDocumentUrl)}>
                  <FontAwesome5 name="file-alt" size={11} color="#475569" />
                  <Text style={styles.docBtnText}>RC</Text>
                </TouchableOpacity>
              ) : null}
              {v.licenseUrl ? (
                <TouchableOpacity style={styles.docBtn} onPress={() => Linking.openURL(v.licenseUrl)}>
                  <FontAwesome5 name="id-card" size={11} color="#475569" />
                  <Text style={styles.docBtnText}>License</Text>
                </TouchableOpacity>
              ) : null}
            </View>

            <View style={styles.actionRow}>
              <TouchableOpacity
                style={styles.outlineBtn}
                onPress={() => {
                  setEditingVehicle(v);
                  const kg = v.capacityKg || (v.capacityTons ? v.capacityTons * 1000 : '');
                  setCapacityKg(String(kg));
                  setRcUrl(v.rcDocumentUrl || '');
                  setLicenseUrl(v.licenseUrl || '');
                }}
              >
                <FontAwesome5 name="edit" size={12} color="#475569" style={{ marginRight: 5 }} />
                <Text style={styles.outlineBtnText}>Edit Details</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.outlineBtn, { borderColor: ACCENT }]}
                onPress={() => {
                  setLocationTarget(v);
                  setSelectedState(''); setSelectedCity(''); setSelectedLocation('');
                }}
              >
                <FontAwesome5 name="map-marker-alt" size={12} color={ACCENT} style={{ marginRight: 5 }} />
                <Text style={[styles.outlineBtnText, { color: ACCENT }]}>Update Location</Text>
              </TouchableOpacity>
            </View>
          </View>
        );
      })}

      {/* ── Add Vehicle Button ────────────────────────────────────────── */}
      <TouchableOpacity
        style={[styles.addBtn, showAddForm && { backgroundColor: '#64748b' }]}
        onPress={() => { setShowAddForm(!showAddForm); resetForm(); }}
      >
        <FontAwesome5 name={showAddForm ? 'times' : 'plus'} size={14} color="#fff" style={{ marginRight: 8 }} />
        <Text style={styles.addBtnText}>{showAddForm ? 'Cancel' : vehicles.length > 0 ? 'Add Another Vehicle' : 'Register First Vehicle'}</Text>
      </TouchableOpacity>

      {/* ── Add Vehicle Form ──────────────────────────────────────────── */}
      {showAddForm && (
        <View style={styles.formCard}>
          <Text style={styles.formTitle}>Register 2-Wheeler</Text>

          <Text style={styles.label}>Registration Number *</Text>
          <TextInput style={styles.input} placeholder="e.g. MH-12-AB-1234" value={regNum} onChangeText={setRegNum} />

          <Text style={styles.label}>Capacity (kg) * — max 15 kg</Text>
          <TextInput style={styles.input} placeholder="e.g. 10" keyboardType="numeric" value={capacityKg} onChangeText={setCapacityKg} />

          <Text style={styles.label}>Operating Location *</Text>
          <View style={styles.pickerWrapper}>
            <Picker selectedValue="India" style={styles.picker}><Picker.Item label="India" value="India" /></Picker>
          </View>
          <View style={styles.pickerWrapper}>
            <Picker selectedValue={selectedState} onValueChange={(v) => { setSelectedState(v); setSelectedCity(''); setSelectedLocation(''); }} style={styles.picker}>
              <Picker.Item label="Select State" value="" />
              {STATES.map(s => <Picker.Item key={s} label={s} value={s} />)}
            </Picker>
          </View>
          <View style={styles.pickerWrapper}>
            <Picker selectedValue={selectedCity} enabled={!!selectedState} onValueChange={(v) => { setSelectedCity(v); setSelectedLocation(''); }} style={styles.picker}>
              <Picker.Item label="Select City" value="" />
              {selectedState && CITIES_BY_STATE[selectedState]?.map(c => <Picker.Item key={c} label={c} value={c} />)}
            </Picker>
          </View>
          <View style={styles.pickerWrapper}>
            <Picker selectedValue={selectedLocation} enabled={!!selectedCity} onValueChange={setSelectedLocation} style={styles.picker}>
              <Picker.Item label="Select Area" value="" />
              {selectedCity && LOCATIONS_BY_CITY[selectedCity]?.map(l => <Picker.Item key={l} label={l} value={l} />)}
            </Picker>
          </View>

          <Text style={styles.label}>Documents *</Text>
          <TextInput style={styles.input} placeholder="RC Document URL *" value={rcUrl} onChangeText={setRcUrl} />
          <TextInput style={styles.input} placeholder="Driving License URL *" value={licenseUrl} onChangeText={setLicenseUrl} />

          <TouchableOpacity style={styles.switchRow} activeOpacity={0.8} onPress={() => setRateAccepted(!rateAccepted)}>
            <Switch value={rateAccepted} onValueChange={setRateAccepted} trackColor={{ false: '#cbd5e1', true: `${ACCENT}60` }} thumbColor={rateAccepted ? ACCENT : '#f8fafc'} />
            <Text style={styles.switchLabel}>I accept the EasyRoute rate cards and platform commission.</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.switchRow} activeOpacity={0.8} onPress={() => setPrivacyAccepted(!privacyAccepted)}>
            <Switch value={privacyAccepted} onValueChange={setPrivacyAccepted} trackColor={{ false: '#cbd5e1', true: `${ACCENT}60` }} thumbColor={privacyAccepted ? ACCENT : '#f8fafc'} />
            <Text style={styles.switchLabel}>I accept the Privacy Policy.</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.submitBtn} onPress={handleRegisterVehicle} disabled={submitting}>
            {submitting ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitBtnText}>Register Vehicle</Text>}
          </TouchableOpacity>
        </View>
      )}

      {/* ── Edit Modal ────────────────────────────────────────────────── */}
      <Modal visible={!!editingVehicle} transparent animationType="slide" onRequestClose={() => setEditingVehicle(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Vehicle Details</Text>
              <TouchableOpacity onPress={() => setEditingVehicle(null)}>
                <FontAwesome5 name="times" size={18} color="#475569" />
              </TouchableOpacity>
            </View>
            {editingVehicle && <Text style={styles.modalSubtitle}>{editingVehicle.registrationNumber}</Text>}

            <Text style={styles.label}>Capacity (kg)</Text>
            <TextInput style={styles.input} placeholder="Capacity in kg" keyboardType="numeric" value={capacityKg} onChangeText={setCapacityKg} />

            <Text style={styles.label}>RC Document URL *</Text>
            <TextInput style={styles.input} placeholder="Paste RC document URL" value={rcUrl} onChangeText={setRcUrl} />

            <Text style={styles.label}>Driving License URL *</Text>
            <TextInput style={styles.input} placeholder="Paste license URL" value={licenseUrl} onChangeText={setLicenseUrl} />

            <View style={styles.modalActions}>
              <TouchableOpacity style={[styles.outlineBtn, { flex: 1 }]} onPress={() => setEditingVehicle(null)}>
                <Text style={styles.outlineBtnText}>Cancel</Text>
              </TouchableOpacity>
              <View style={{ width: 12 }} />
              <TouchableOpacity style={[styles.submitBtn, { flex: 2 }]} onPress={handleUpdateVehicle} disabled={submitting}>
                {submitting ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitBtnText}>Save Changes</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ── Location Modal ────────────────────────────────────────────── */}
      <Modal visible={!!locationTarget} transparent animationType="slide" onRequestClose={() => setLocationTarget(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Update Operating Location</Text>
              <TouchableOpacity onPress={() => setLocationTarget(null)}>
                <FontAwesome5 name="times" size={18} color="#475569" />
              </TouchableOpacity>
            </View>
            {locationTarget && <Text style={styles.modalSubtitle}>{locationTarget.registrationNumber}</Text>}

            <View style={styles.pickerWrapper}>
              <Picker selectedValue="India" style={styles.picker}><Picker.Item label="India" value="India" /></Picker>
            </View>
            <View style={styles.pickerWrapper}>
              <Picker selectedValue={selectedState} onValueChange={(v) => { setSelectedState(v); setSelectedCity(''); setSelectedLocation(''); }} style={styles.picker}>
                <Picker.Item label="Select State" value="" />
                {STATES.map(s => <Picker.Item key={s} label={s} value={s} />)}
              </Picker>
            </View>
            <View style={styles.pickerWrapper}>
              <Picker selectedValue={selectedCity} enabled={!!selectedState} onValueChange={(v) => { setSelectedCity(v); setSelectedLocation(''); }} style={styles.picker}>
                <Picker.Item label="Select City" value="" />
                {selectedState && CITIES_BY_STATE[selectedState]?.map(c => <Picker.Item key={c} label={c} value={c} />)}
              </Picker>
            </View>
            <View style={styles.pickerWrapper}>
              <Picker selectedValue={selectedLocation} enabled={!!selectedCity} onValueChange={setSelectedLocation} style={styles.picker}>
                <Picker.Item label="Select Area" value="" />
                {selectedCity && LOCATIONS_BY_CITY[selectedCity]?.map(l => <Picker.Item key={l} label={l} value={l} />)}
              </Picker>
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity style={[styles.outlineBtn, { flex: 1 }]} onPress={() => setLocationTarget(null)}>
                <Text style={styles.outlineBtnText}>Cancel</Text>
              </TouchableOpacity>
              <View style={{ width: 12 }} />
              <TouchableOpacity style={[styles.submitBtn, { flex: 2 }]} onPress={handleUpdateLocation} disabled={submitting}>
                {submitting ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitBtnText}>Save Location</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

    </ScrollView>
  );
};

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  container: { flex: 1, padding: 16 },
  content: { paddingBottom: 40 },

  vehicleCard: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderLeftWidth: 4,
    borderLeftColor: ACCENT,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  cardTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  regRow: { flexDirection: 'row', alignItems: 'center' },
  regNumber: { fontSize: 18, fontWeight: '800', color: '#1e293b' },
  vehicleMeta: { fontSize: 13, color: '#64748b', marginBottom: 8 },
  locationRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#ecfdf5', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20, alignSelf: 'flex-start', marginBottom: 12 },
  locationText: { fontSize: 11, color: ACCENT, fontWeight: '600', marginLeft: 6 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 20 },
  statusText: { fontSize: 12, fontWeight: 'bold' },

  availRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: '#f1f5f9', paddingTop: 12, marginBottom: 12 },
  availLabel: { fontSize: 14, fontWeight: '600', color: '#334155' },

  docRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  docBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#f1f5f9', paddingVertical: 7, borderRadius: 6 },
  docBtnText: { fontSize: 12, color: '#475569', marginLeft: 5, fontWeight: '500' },

  actionRow: { flexDirection: 'row', gap: 10 },
  outlineBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 8, paddingVertical: 9,
  },
  outlineBtnText: { color: '#475569', fontWeight: '600', fontSize: 13 },

  addBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: ACCENT, borderRadius: 10, paddingVertical: 14, marginBottom: 20,
  },
  addBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 15 },

  formCard: {
    backgroundColor: '#fff', borderRadius: 14, padding: 18, marginBottom: 20,
    borderWidth: 1, borderColor: '#e2e8f0',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 6, elevation: 2,
  },
  formTitle: { fontSize: 17, fontWeight: '800', color: '#1e293b', marginBottom: 16, borderBottomWidth: 1, borderBottomColor: '#f1f5f9', paddingBottom: 12 },
  label: { fontSize: 13, fontWeight: '600', color: '#475569', marginBottom: 5 },
  input: {
    backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#cbd5e1',
    borderRadius: 8, paddingHorizontal: 12, height: 44, fontSize: 14, color: '#1e293b', marginBottom: 12,
  },
  pickerWrapper: {
    backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#cbd5e1',
    borderRadius: 8, overflow: 'hidden', height: 44, justifyContent: 'center', marginBottom: 12,
  },
  picker: { height: 44 },
  switchRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12, paddingRight: 24 },
  switchLabel: { fontSize: 12, color: '#475569', marginLeft: 10, flex: 1 },
  submitBtn: { backgroundColor: ACCENT, borderRadius: 8, paddingVertical: 13, alignItems: 'center', marginTop: 6 },
  submitBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 15 },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 24, paddingBottom: 40 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  modalTitle: { fontSize: 18, fontWeight: '800', color: '#1e293b' },
  modalSubtitle: { fontSize: 13, color: '#64748b', marginBottom: 16 },
  modalActions: { flexDirection: 'row', marginTop: 8 },
});

export default PickupVehicleTab;
