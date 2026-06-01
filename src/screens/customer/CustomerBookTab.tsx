import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TextInput, TouchableOpacity, ActivityIndicator, Alert, Switch, Platform } from 'react-native';
import { apiV1 } from '../../api/config';
import { styles } from './CustomerStyles';
import RazorpayCheckout from 'react-native-razorpay';
import DateTimePicker from '@react-native-community/datetimepicker';

interface CustomerBookTabProps {
  fetchShipments: () => void;
  setActiveTab: (tab: number) => void;
}

export default function CustomerBookTab({ fetchShipments, setActiveTab }: CustomerBookTabProps) {
  const [pickupAddress, setPickupAddress] = useState('');
  const [pickupCity, setPickupCity] = useState('');
  const [dropAddress, setDropAddress] = useState('');
  const [dropCity, setDropCity] = useState('');
  const [distanceKm, setDistanceKm] = useState(0);
  const [scheduledTime, setScheduledTime] = useState('');
  const [scheduledDateObj, setScheduledDateObj] = useState(new Date());
  const [showPicker, setShowPicker] = useState(false);
  const [pickerMode, setPickerMode] = useState<'date' | 'time'>('date');
  const [paymentMode, setPaymentMode] = useState('ONLINE');
  const [items, setItems] = useState([{ itemName: '', quantity: '1', weightKg: '10', description: '', fragile: false }]);
  const [bookingLoading, setBookingLoading] = useState(false);

  const [estimatedCost, setEstimatedCost] = useState(0);

  const totalWeight = items.reduce((acc, item) => {
    return acc + (parseInt(item.quantity) || 0) * (parseFloat(item.weightKg) || 0);
  }, 0);

  useEffect(() => {
    const fetchEstimate = async () => {
      if (pickupCity && dropCity && items.length > 0) {
        try {
          const payload = {
            pickupCity,
            dropCity,
            items: items.map(it => ({
              itemName: it.itemName,
              quantity: parseInt(it.quantity) || 1,
              weightKg: parseFloat(it.weightKg) || 10,
              fragile: it.fragile
            }))
          };
          const res = await apiV1.post('/shipments/estimate', payload);
          if (res.data?.data) {
            setDistanceKm(res.data.data.distanceKm);
            setEstimatedCost(res.data.data.estimatedCost);
          }
        } catch (error) {
          console.log('Estimate fetch failed:', error);
        }
      }
    };
    
    const timeoutId = setTimeout(() => {
      fetchEstimate();
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [pickupCity, dropCity, items]);



  const showMode = (currentMode: 'date' | 'time') => {
    setShowPicker(true);
    setPickerMode(currentMode);
  };

  const onDateChange = (event: any, selectedDate?: Date) => {
    setShowPicker(Platform.OS === 'ios');
    if (selectedDate) {
      setScheduledDateObj(selectedDate);
      
      const formatted = selectedDate.toISOString().slice(0, 16).replace('T', ' ');
      setScheduledTime(formatted);
      
      if (pickerMode === 'date' && Platform.OS === 'android') {
        setPickerMode('time');
        setShowPicker(true);
      }
    }
  };

  const handleBookShipment = async () => {
    if (!pickupAddress || !pickupCity || !dropAddress || !dropCity || !scheduledTime) {
      Alert.alert('Error', 'Please fill in all routing and schedule fields');
      return;
    }
    const invalidItems = items.some(item => !item.itemName || parseInt(item.quantity) < 1 || parseFloat(item.weightKg) <= 0);
    if (invalidItems) {
      Alert.alert('Error', 'All items must have a name, quantity >= 1, and weight > 0');
      return;
    }
    setBookingLoading(true);
    try {
      const pickupLat = (12.9 + Math.random() * 10).toFixed(6);
      const pickupLng = (77.5 + Math.random() * 10).toFixed(6);
      const dropLat   = (12.9 + Math.random() * 10).toFixed(6);
      const dropLng   = (77.5 + Math.random() * 10).toFixed(6);
      
      let scheduledDate;
      try {
          scheduledDate = new Date(scheduledTime).toISOString().slice(0, 19);
      } catch (e) {
          scheduledDate = new Date().toISOString().slice(0, 19); 
      }

      const payload = {
        pickupAddress, pickupCity, dropAddress, dropCity,
        pickupLat, pickupLng, dropLat, dropLng,
        distanceKm,
        paymentMode,
        scheduledPickupTime: scheduledDate,
        items: items.map(it => ({
          itemName:    it.itemName,
          quantity:    parseInt(it.quantity),
          weightKg:   parseFloat(it.weightKg),
          description: it.description,
          fragile:     it.fragile
        }))
      };
      
      const res = await apiV1.post('/shipments', payload);
      const data = res.data.data;
      
      if (paymentMode === 'ONLINE' && data.razorpayOrderId) {
         try {
           const options = {
             description: 'Payment for shipment',
             image: 'https://i.imgur.com/3g7nmJC.png',
             currency: 'INR',
             key: data.razorpayKey,
             amount: Math.round(estimatedCost * 100),
             name: 'EasyRoute Logistics',
             order_id: data.razorpayOrderId,
             theme: { color: '#4F46E5' }
           };
           
           const rzpData = await RazorpayCheckout.open(options);
           
           await apiV1.post(`/shipments/${data.id}/verify-payment`, {
               razorpayPaymentId: rzpData.razorpay_payment_id,
               razorpayOrderId: rzpData.razorpay_order_id,
               razorpaySignature: rzpData.razorpay_signature
           });
           Alert.alert('Success', 'Payment successful! Shipment booked.');
         } catch (paymentError: any) {
           console.log('Payment Error:', paymentError);
           if (paymentError instanceof TypeError || (paymentError.message && (paymentError.message.includes('open') || paymentError.message.includes('undefined')))) {
             Alert.alert(
               'Expo Go Detected',
               'Native Razorpay SDK cannot run in standard Expo Go. Would you like to simulate a successful payment?',
               [
                 { text: 'Cancel', style: 'cancel', onPress: () => {
                     Alert.alert('Payment Cancelled', 'Your payment was not completed. Shipment is saved as PENDING.');
                     setPickupAddress(''); setPickupCity(''); setDropAddress(''); setDropCity(''); setDistanceKm(0);
                     setScheduledTime(''); setScheduledDateObj(new Date());
                     setItems([{ itemName: '', quantity: '1', weightKg: '10', description: '', fragile: false }]);
                     fetchShipments();
                     setActiveTab(1);
                 }},
                 { text: 'Simulate Success', onPress: async () => {
                     try {
                       await apiV1.post(`/shipments/${data.id}/verify-payment`, {
                           razorpayPaymentId: 'mock_pay_' + Math.floor(Math.random()*10000),
                           razorpayOrderId: data.razorpayOrderId,
                           razorpaySignature: 'mock_signature'
                       });
                       Alert.alert('Success', 'Mock payment successful! Shipment booked.');
                       setPickupAddress(''); setPickupCity(''); setDropAddress(''); setDropCity(''); setDistanceKm(0);
                       setScheduledTime(''); setScheduledDateObj(new Date());
                       setItems([{ itemName: '', quantity: '1', weightKg: '10', description: '', fragile: false }]);
                       fetchShipments();
                       setActiveTab(1);
                     } catch (e: any) {
                        const errorMsg = e?.response?.data?.message || e.message || 'Unknown error';
                        console.log('Mock Payment Error:', errorMsg);
                        Alert.alert('Error', `Mock payment failed: ${errorMsg}`);
                     }
                 }}
               ]
             );
             return;
           }
           Alert.alert('Payment Cancelled', 'Your payment was not completed. Shipment is saved as PENDING.');
         }
      } else {
         Alert.alert('Success', 'Shipment booked successfully!');
      }

      setPickupAddress(''); setPickupCity(''); setDropAddress(''); setDropCity(''); setDistanceKm(0);
      setScheduledTime('');
      setScheduledDateObj(new Date());
      setItems([{ itemName: '', quantity: '1', weightKg: '10', description: '', fragile: false }]);
      fetchShipments();
      setActiveTab(1);
    } catch (error: any) {
      Alert.alert('Error', error?.response?.data?.message || 'Failed to book shipment');
    } finally {
      setBookingLoading(false);
    }
  };

  const handleAddItem = () => setItems([...items, { itemName: '', quantity: '1', weightKg: '10', description: '', fragile: false }]);
  const handleRemoveItem = (index: number) => {
    if (items.length > 1) setItems(items.filter((_, i) => i !== index));
  };
  const handleItemChange = (index: number, field: string, value: any) => {
    const newItems = [...items];
    (newItems[index] as any)[field] = value;
    setItems(newItems);
  };

  return (
    <ScrollView style={styles.formContainer} showsVerticalScrollIndicator={false}>
      <Text style={styles.formTitle}>Book a New Shipment</Text>
      
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={[styles.inputGroup, { flex: 1 }]}>
          <Text style={styles.inputLabel}>Pickup Address</Text>
          <TextInput style={styles.input} placeholder="Address" value={pickupAddress} onChangeText={setPickupAddress} placeholderTextColor="#94A3B8" />
        </View>
        <View style={[styles.inputGroup, { flex: 1 }]}>
          <Text style={styles.inputLabel}>Pickup City</Text>
          <TextInput style={styles.input} placeholder="City" value={pickupCity} onChangeText={setPickupCity} placeholderTextColor="#94A3B8" />
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={[styles.inputGroup, { flex: 1 }]}>
          <Text style={styles.inputLabel}>Drop Address</Text>
          <TextInput style={styles.input} placeholder="Address" value={dropAddress} onChangeText={setDropAddress} placeholderTextColor="#94A3B8" />
        </View>
        <View style={[styles.inputGroup, { flex: 1 }]}>
          <Text style={styles.inputLabel}>Drop City</Text>
          <TextInput style={styles.input} placeholder="City" value={dropCity} onChangeText={setDropCity} placeholderTextColor="#94A3B8" />
        </View>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Scheduled Time</Text>
        <TouchableOpacity style={styles.input} onPress={() => showMode('date')}>
          <Text style={{ color: scheduledTime ? '#0F172A' : '#94A3B8' }}>
            {scheduledTime || 'Tap to select Date & Time'}
          </Text>
        </TouchableOpacity>
        {showPicker && (
          <DateTimePicker
            value={scheduledDateObj}
            mode={pickerMode}
            is24Hour={true}
            display="default"
            onChange={onDateChange}
          />
        )}
      </View>

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, marginTop: 10 }}>
        <Text style={[styles.inputLabel, { marginBottom: 0 }]}>Cargo Items</Text>
        <TouchableOpacity onPress={handleAddItem}>
          <Text style={{ color: '#4F46E5', fontWeight: '600', fontSize: 13 }}>+ Add Item</Text>
        </TouchableOpacity>
      </View>

      {items.map((item, idx) => (
        <View key={idx} style={{ backgroundColor: 'rgba(0,0,0,0.02)', padding: 12, borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0', marginBottom: 10 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
            <Text style={{ fontSize: 12, color: '#64748B', fontWeight: '600' }}>Item #{idx + 1}</Text>
            {items.length > 1 && (
              <TouchableOpacity onPress={() => handleRemoveItem(idx)}>
                <Text style={{ color: '#DC2626', fontSize: 12 }}>Remove</Text>
              </TouchableOpacity>
            )}
          </View>
          <TextInput style={[styles.input, { marginBottom: 8 }]} placeholder="Item Name" value={item.itemName} onChangeText={(v) => handleItemChange(idx, 'itemName', v)} placeholderTextColor="#94A3B8" />
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
            <TextInput style={[styles.input, { flex: 1 }]} placeholder="Qty" keyboardType="numeric" value={item.quantity} onChangeText={(v) => handleItemChange(idx, 'quantity', v)} placeholderTextColor="#94A3B8" />
            <TextInput style={[styles.input, { flex: 1 }]} placeholder="Wt (kg)" keyboardType="numeric" value={item.weightKg} onChangeText={(v) => handleItemChange(idx, 'weightKg', v)} placeholderTextColor="#94A3B8" />
          </View>
          <TextInput style={[styles.input, { marginBottom: 8 }]} placeholder="Description (Optional)" value={item.description} onChangeText={(v) => handleItemChange(idx, 'description', v)} placeholderTextColor="#94A3B8" />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Switch value={item.fragile} onValueChange={(v) => handleItemChange(idx, 'fragile', v)} />
            <Text style={{ fontSize: 13, color: '#475569' }}>Fragile</Text>
          </View>
        </View>
      ))}

      {totalWeight > 0 && (
        <View style={{ backgroundColor: '#EEF2FF', borderColor: '#4F46E5', borderWidth: 1, borderRadius: 12, padding: 16, marginTop: 10, marginBottom: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View>
            <Text style={{ fontSize: 12, color: '#4F46E5' }}>Cargo Wt: {totalWeight.toFixed(1)}kg • Dist: {distanceKm.toFixed(1)}km</Text>
            <Text style={{ fontSize: 14, fontWeight: '700', color: '#1E293B' }}>Estimated Fare</Text>
          </View>
          <Text style={{ fontSize: 20, fontWeight: '800', color: '#4F46E5' }}>₹{estimatedCost.toFixed(2)}</Text>
        </View>
      )}

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Payment Method</Text>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <TouchableOpacity
            style={[styles.input, { flex: 1, alignItems: 'center', borderColor: paymentMode === 'ONLINE' ? '#4F46E5' : '#E2E8F0', backgroundColor: paymentMode === 'ONLINE' ? '#EEF2FF' : '#FFF' }]}
            onPress={() => setPaymentMode('ONLINE')}
          >
            <Text style={{ fontWeight: paymentMode === 'ONLINE' ? '700' : '500', color: paymentMode === 'ONLINE' ? '#4F46E5' : '#475569' }}>Online</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.input, { flex: 1, alignItems: 'center', borderColor: paymentMode === 'COD' ? '#4F46E5' : '#E2E8F0', backgroundColor: paymentMode === 'COD' ? '#EEF2FF' : '#FFF' }]}
            onPress={() => setPaymentMode('COD')}
          >
            <Text style={{ fontWeight: paymentMode === 'COD' ? '700' : '500', color: paymentMode === 'COD' ? '#4F46E5' : '#475569' }}>COD</Text>
          </TouchableOpacity>
        </View>
      </View>

      <TouchableOpacity style={styles.primaryButton} onPress={handleBookShipment} disabled={bookingLoading}>
        {bookingLoading ? <ActivityIndicator color="#FFF" /> : <Text style={styles.primaryButtonText}>Confirm Booking</Text>}
      </TouchableOpacity>
      <View style={{ height: 40 }} />
    </ScrollView>
  );
}
