import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity,
  ActivityIndicator, Alert, Linking, Switch, Modal
} from 'react-native';
import { Picker } from '@react-native-picker/picker';
import { apiV1 } from '../../api/config';
import { FontAwesome5 } from '@expo/vector-icons';
import { STATES, CITIES_BY_STATE, LOCATIONS_BY_CITY } from '../../utils/locations';

const ACCENT = '#4f46e5';

const DriverVehicleTab = () => {
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [trucks, setTrucks] = useState<any[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingTruck, setEditingTruck] = useState<any | null>(null); // truck being edited
  const [locationTarget, setLocationTarget] = useState<any | null>(null); // truck for location update

  // ── Add / Edit Form State ────────────────────────────────────────────────────
  const [regNum, setRegNum] = useState('');
  const [truckType, setTruckType] = useState('MINI');
  const [capacity, setCapacity] = useState('');
  const [rcUrl, setRcUrl] = useState('');
  const [licenseUrl, setLicenseUrl] = useState('');
  const [insuranceUrl, setInsuranceUrl] = useState('');
  const [rateAccepted, setRateAccepted] = useState(false);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [selectedState, setSelectedState] = useState('');
  const [selectedCity, setSelectedCity] = useState('');
  const [selectedLocation, setSelectedLocation] = useState('');

  useEffect(() => { fetchTrucks(); }, []);

  const fetchTrucks = async () => {
    try {
      const res = await apiV1.get('/trucks/mine');
      setTrucks(res.data?.data || []);
    } catch { setTrucks([]); }
    finally { setLoading(false); }
  };

  // ── Reset add form ───────────────────────────────────────────────────────────
  const resetForm = () => {
    setRegNum(''); setTruckType('MINI'); setCapacity('');
    setRcUrl(''); setLicenseUrl(''); setInsuranceUrl('');
    setRateAccepted(false); setPrivacyAccepted(false);
    setSelectedState(''); setSelectedCity(''); setSelectedLocation('');
  };

  // ── Register new truck ───────────────────────────────────────────────────────
  const handleRegisterTruck = async () => {
    if (!regNum || !rcUrl || !licenseUrl || !rateAccepted || !privacyAccepted) {
      Alert.alert('Missing Fields', 'Please fill all required fields and accept both policies.');
      return;
    }
    if (!selectedState || !selectedCity || !selectedLocation) {
      Alert.alert('Location Required', 'Please select your complete operating location.');
      return;
    }
    setSubmitting(true);
    try {
      await apiV1.post('/trucks/register', {
        registrationNumber: regNum,
        truckType,
        capacityTons: parseFloat(capacity),
        rcDocumentUrl: rcUrl,
        licenseUrl,
        insuranceUrl,
        rateCardAccepted: rateAccepted,
        currentRouteArea: `${selectedLocation}, ${selectedCity}, ${selectedState}`,
      });
      Alert.alert('Success', 'Vehicle registered! Awaiting admin approval.');
      resetForm();
      setShowAddForm(false);
      fetchTrucks();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Registration failed');
    } finally { setSubmitting(false); }
  };

  // ── Update existing truck details ────────────────────────────────────────────
  const handleUpdateTruck = async () => {
    if (!editingTruck) return;
    setSubmitting(true);
    try {
      await apiV1.put(`/trucks/${editingTruck.id}`, {
        capacityTons: parseFloat(capacity) || editingTruck.capacityTons,
        rcDocumentUrl: rcUrl || editingTruck.rcDocumentUrl,
        licenseUrl: licenseUrl || editingTruck.licenseUrl,
      });
      Alert.alert('Success', 'Vehicle details updated!');
      setEditingTruck(null);
      fetchTrucks();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Update failed');
    } finally { setSubmitting(false); }
  };

  // ── Update location ──────────────────────────────────────────────────────────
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
      fetchTrucks();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Location update failed');
    } finally { setSubmitting(false); }
  };

  const handleToggleAvailability = async (truck: any) => {
    try {
      await apiV1.put(`/trucks/${truck.id}/availability`);
      fetchTrucks();
    } catch { Alert.alert('Error', 'Failed to toggle availability'); }
  };

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color={ACCENT} /></View>;
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>

      {/* ── My Vehicles List ─────────────────────────────────────────── */}
      {trucks.map((truck) => (
        <View key={truck.id} style={styles.vehicleCard}>
          <View style={styles.cardTopRow}>
            <View style={styles.regRow}>
              <FontAwesome5 name="truck" size={16} color={ACCENT} style={{ marginRight: 8 }} />
              <Text style={styles.regNumber}>{truck.registrationNumber}</Text>
            </View>
            <View style={[styles.statusBadge, { backgroundColor: truck.verified ? '#dcfce7' : '#fef3c7' }]}>
              <Text style={[styles.statusText, { color: truck.verified ? '#166534' : '#b45309' }]}>
                {truck.verified ? 'Approved' : 'Pending'}
              </Text>
            </View>
          </View>

          <Text style={styles.truckMeta}>{truck.truckType} · {truck.capacityTons} Tons</Text>

          <View style={styles.locationRow}>
            <FontAwesome5 name="map-marker-alt" size={11} color={ACCENT} />
            <Text style={styles.locationText}>{truck.currentRouteArea || 'No location set'}</Text>
          </View>



          {/* Documents */}
          <View style={styles.docRow}>
            {truck.rcDocumentUrl ? (
              <TouchableOpacity style={styles.docBtn} onPress={() => Linking.openURL(truck.rcDocumentUrl)}>
                <FontAwesome5 name="file-alt" size={11} color="#475569" />
                <Text style={styles.docBtnText}>RC</Text>
              </TouchableOpacity>
            ) : null}
            {truck.licenseUrl ? (
              <TouchableOpacity style={styles.docBtn} onPress={() => Linking.openURL(truck.licenseUrl)}>
                <FontAwesome5 name="id-card" size={11} color="#475569" />
                <Text style={styles.docBtnText}>License</Text>
              </TouchableOpacity>
            ) : null}
            {truck.insuranceUrl ? (
              <TouchableOpacity style={styles.docBtn} onPress={() => Linking.openURL(truck.insuranceUrl)}>
                <FontAwesome5 name="shield-alt" size={11} color="#475569" />
                <Text style={styles.docBtnText}>Insurance</Text>
              </TouchableOpacity>
            ) : null}
          </View>

          {/* Action Buttons */}
          <View style={styles.actionRow}>
            <TouchableOpacity
              style={styles.outlineBtn}
              onPress={() => {
                setEditingTruck(truck);
                setCapacity(String(truck.capacityTons || ''));
                setRcUrl(truck.rcDocumentUrl || '');
                setLicenseUrl(truck.licenseUrl || '');
                setInsuranceUrl(truck.insuranceUrl || '');
              }}
            >
              <FontAwesome5 name="edit" size={12} color="#475569" style={{ marginRight: 5 }} />
              <Text style={styles.outlineBtnText}>Edit Details</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.outlineBtn, { borderColor: ACCENT }]}
              onPress={() => {
                setLocationTarget(truck);
                setSelectedState(''); setSelectedCity(''); setSelectedLocation('');
              }}
            >
              <FontAwesome5 name="map-marker-alt" size={12} color={ACCENT} style={{ marginRight: 5 }} />
              <Text style={[styles.outlineBtnText, { color: ACCENT }]}>Update Location</Text>
            </TouchableOpacity>
          </View>
        </View>
      ))}

      {/* ── Add New Vehicle Button ───────────────────────────────────── */}
      <TouchableOpacity
        style={[styles.addVehicleBtn, showAddForm && { backgroundColor: '#64748b' }]}
        onPress={() => { setShowAddForm(!showAddForm); resetForm(); }}
      >
        <FontAwesome5 name={showAddForm ? 'times' : 'plus'} size={14} color="#fff" style={{ marginRight: 8 }} />
        <Text style={styles.addVehicleBtnText}>{showAddForm ? 'Cancel' : trucks.length > 0 ? 'Add Another Vehicle' : 'Register First Vehicle'}</Text>
      </TouchableOpacity>

      {/* ── Add Vehicle Form ─────────────────────────────────────────── */}
      {showAddForm && (
        <View style={styles.formCard}>
          <Text style={styles.formTitle}>Register Transport Vehicle</Text>

          <Text style={styles.label}>Registration Number *</Text>
          <TextInput style={styles.input} placeholder="e.g. MH-12-AB-1234" value={regNum} onChangeText={setRegNum} />

          <View style={styles.twoCol}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Vehicle Type</Text>
              <View style={styles.pickerWrapper}>
                <Picker selectedValue={truckType} onValueChange={setTruckType} style={styles.picker}>
                  <Picker.Item label="Mini Truck" value="MINI" />
                  <Picker.Item label="Medium Cargo" value="MEDIUM" />
                  <Picker.Item label="Large Lorry" value="LARGE" />
                  <Picker.Item label="Heavy Multi-Axle" value="HEAVY" />
                </Picker>
              </View>
            </View>
            <View style={{ width: 12 }} />
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Capacity (Tons) *</Text>
              <TextInput style={styles.input} placeholder="e.g. 1.5" keyboardType="numeric" value={capacity} onChangeText={setCapacity} />
            </View>
          </View>

          <Text style={styles.label}>Operating Location *</Text>
          <View style={styles.twoCol}>
            <View style={[styles.pickerWrapper, { flex: 1 }]}><Picker selectedValue="India" style={styles.picker}><Picker.Item label="India" value="India" /></Picker></View>
            <View style={{ width: 12 }} />
            <View style={[styles.pickerWrapper, { flex: 1 }]}>
              <Picker selectedValue={selectedState} onValueChange={(v) => { setSelectedState(v); setSelectedCity(''); setSelectedLocation(''); }} style={styles.picker}>
                <Picker.Item label="State" value="" />
                {STATES.map(s => <Picker.Item key={s} label={s} value={s} />)}
              </Picker>
            </View>
          </View>
          <View style={[styles.twoCol, { marginTop: 0 }]}>
            <View style={[styles.pickerWrapper, { flex: 1 }]}>
              <Picker selectedValue={selectedCity} enabled={!!selectedState} onValueChange={(v) => { setSelectedCity(v); setSelectedLocation(''); }} style={styles.picker}>
                <Picker.Item label="City" value="" />
                {selectedState && CITIES_BY_STATE[selectedState]?.map(c => <Picker.Item key={c} label={c} value={c} />)}
              </Picker>
            </View>
            <View style={{ width: 12 }} />
            <View style={[styles.pickerWrapper, { flex: 1 }]}>
              <Picker selectedValue={selectedLocation} enabled={!!selectedCity} onValueChange={setSelectedLocation} style={styles.picker}>
                <Picker.Item label="Area" value="" />
                {selectedCity && LOCATIONS_BY_CITY[selectedCity]?.map(l => <Picker.Item key={l} label={l} value={l} />)}
              </Picker>
            </View>
          </View>

          <Text style={styles.label}>Documents *</Text>
          <TextInput style={styles.input} placeholder="RC Document URL *" value={rcUrl} onChangeText={setRcUrl} />
          <TextInput style={styles.input} placeholder="Driving License URL *" value={licenseUrl} onChangeText={setLicenseUrl} />
          <TextInput style={styles.input} placeholder="Insurance URL (optional)" value={insuranceUrl} onChangeText={setInsuranceUrl} />

          <TouchableOpacity style={styles.switchRow} activeOpacity={0.8} onPress={() => setRateAccepted(!rateAccepted)}>
            <Switch value={rateAccepted} onValueChange={setRateAccepted} trackColor={{ false: '#cbd5e1', true: '#818cf8' }} thumbColor={rateAccepted ? ACCENT : '#f8fafc'} />
            <Text style={styles.switchLabel}>I accept the EasyRoute rate cards and 15% platform commission.</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.switchRow} activeOpacity={0.8} onPress={() => setPrivacyAccepted(!privacyAccepted)}>
            <Switch value={privacyAccepted} onValueChange={setPrivacyAccepted} trackColor={{ false: '#cbd5e1', true: '#818cf8' }} thumbColor={privacyAccepted ? ACCENT : '#f8fafc'} />
            <Text style={styles.switchLabel}>I accept the Privacy Policy.</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.submitBtn} onPress={handleRegisterTruck} disabled={submitting}>
            {submitting ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitBtnText}>Register Vehicle</Text>}
          </TouchableOpacity>
        </View>
      )}

      {/* ── Edit Details Modal ───────────────────────────────────────── */}
      <Modal visible={!!editingTruck} transparent animationType="slide" onRequestClose={() => setEditingTruck(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Vehicle Details</Text>
              <TouchableOpacity onPress={() => setEditingTruck(null)}>
                <FontAwesome5 name="times" size={18} color="#475569" />
              </TouchableOpacity>
            </View>
            {editingTruck && (
              <Text style={styles.modalSubtitle}>{editingTruck.registrationNumber}</Text>
            )}

            <Text style={styles.label}>Capacity (Tons)</Text>
            <TextInput style={styles.input} placeholder="Capacity" keyboardType="numeric" value={capacity} onChangeText={setCapacity} />

            <Text style={styles.label}>RC Document URL *</Text>
            <TextInput style={styles.input} placeholder="Paste RC document URL here" value={rcUrl} onChangeText={setRcUrl} />

            <Text style={styles.label}>Driving License URL *</Text>
            <TextInput style={styles.input} placeholder="Paste license URL here" value={licenseUrl} onChangeText={setLicenseUrl} />

            <Text style={styles.label}>Insurance URL (optional)</Text>
            <TextInput style={styles.input} placeholder="Paste insurance URL here" value={insuranceUrl} onChangeText={setInsuranceUrl} />

            <View style={styles.modalActions}>
              <TouchableOpacity style={[styles.outlineBtn, { flex: 1 }]} onPress={() => setEditingTruck(null)}>
                <Text style={styles.outlineBtnText}>Cancel</Text>
              </TouchableOpacity>
              <View style={{ width: 12 }} />
              <TouchableOpacity style={[styles.submitBtn, { flex: 2 }]} onPress={handleUpdateTruck} disabled={submitting}>
                {submitting ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitBtnText}>Save Changes</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ── Update Location Modal ────────────────────────────────────── */}
      <Modal visible={!!locationTarget} transparent animationType="slide" onRequestClose={() => setLocationTarget(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Update Operating Location</Text>
              <TouchableOpacity onPress={() => setLocationTarget(null)}>
                <FontAwesome5 name="times" size={18} color="#475569" />
              </TouchableOpacity>
            </View>
            {locationTarget && (
              <Text style={styles.modalSubtitle}>{locationTarget.registrationNumber}</Text>
            )}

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
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  cardTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  regRow: { flexDirection: 'row', alignItems: 'center' },
  regNumber: { fontSize: 18, fontWeight: '800', color: '#1e293b' },
  truckMeta: { fontSize: 13, color: '#64748b', marginBottom: 8 },
  locationRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#eef2ff', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20, alignSelf: 'flex-start', marginBottom: 12 },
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

  addVehicleBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: ACCENT, borderRadius: 10, paddingVertical: 14, marginBottom: 20,
  },
  addVehicleBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 15 },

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
  twoCol: { flexDirection: 'row', alignItems: 'center', marginBottom: 0 },
  pickerWrapper: {
    backgroundColor: '#f8fafc', borderWidth: 1, borderColor: '#cbd5e1',
    borderRadius: 8, overflow: 'hidden', height: 44, justifyContent: 'center', marginBottom: 12,
  },
  picker: { height: 44 },
  switchRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12, paddingRight: 24 },
  switchLabel: { fontSize: 12, color: '#475569', marginLeft: 10, flex: 1 },
  submitBtn: {
    backgroundColor: ACCENT, borderRadius: 8, paddingVertical: 13,
    alignItems: 'center', marginTop: 6,
  },
  submitBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 15 },

  // Modals
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modalContent: {
    backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20,
    padding: 24, paddingBottom: 40,
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  modalTitle: { fontSize: 18, fontWeight: '800', color: '#1e293b' },
  modalSubtitle: { fontSize: 13, color: '#64748b', marginBottom: 16 },
  modalActions: { flexDirection: 'row', marginTop: 8 },
});

export default DriverVehicleTab;
