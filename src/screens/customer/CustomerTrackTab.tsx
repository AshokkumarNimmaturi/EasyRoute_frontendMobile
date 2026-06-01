import React, { useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, TextInput, Modal, Alert } from 'react-native';
import { apiV1 } from '../../api/config';
import { styles } from './CustomerStyles';
import RazorpayCheckout from 'react-native-razorpay';

export default function CustomerTrackTab({ shipments, fetchShipments }: any) {
  const [cancelModalVisible, setCancelModalVisible] = useState(false);
  const [cancellingShipment, setCancellingShipment] = useState<any>(null);
  const [cancelReason, setCancelReason] = useState('');

  const handleCancelShipment = async () => {
    if (!cancelReason.trim()) {
      Alert.alert('Error', 'Cancellation reason is required');
      return;
    }
    if (!cancellingShipment) return;
    
    try {
      await apiV1.put(`/shipments/${cancellingShipment.id}/status`, {
        status: 'CANCELLED',
        cancellationReason: cancelReason
      });
      Alert.alert('Success', 'Shipment cancelled successfully');
      setCancelModalVisible(false);
      setCancellingShipment(null);
      setCancelReason('');
      fetchShipments();
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message || 'Cancellation failed');
    }
  };

  const handlePayNow = async (item: any) => {
    try {
      const options = {
        description: 'Payment for shipment',
        image: 'https://i.imgur.com/3g7nmJC.png',
        currency: 'INR',
        key: item.razorpayKey,
        amount: Math.round(parseFloat(item.estimatedCost || '0') * 100),
        name: 'EasyRoute Logistics',
        order_id: item.razorpayOrderId,
        theme: { color: '#4F46E5' }
      };
      
      const rzpData = await RazorpayCheckout.open(options);
      
      await apiV1.post(`/shipments/${item.id}/verify-payment`, {
          razorpayPaymentId: rzpData.razorpay_payment_id,
          razorpayOrderId: rzpData.razorpay_order_id,
          razorpaySignature: rzpData.razorpay_signature
      });
      Alert.alert('Success', 'Payment successful!');
      fetchShipments();
    } catch (paymentError: any) {
      console.log('Payment Error:', paymentError);
      if (paymentError instanceof TypeError || (paymentError.message && (paymentError.message.includes('open') || paymentError.message.includes('undefined')))) {
        Alert.alert(
          'Expo Go Detected',
          'Native Razorpay SDK cannot run in standard Expo Go. Would you like to simulate a successful payment?',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Simulate Success', onPress: async () => {
                try {
                  await apiV1.post(`/shipments/${item.id}/verify-payment`, {
                      razorpayPaymentId: 'mock_pay_' + Math.floor(Math.random()*10000),
                      razorpayOrderId: item.razorpayOrderId,
                      razorpaySignature: 'mock_signature'
                  });
                  Alert.alert('Success', 'Mock payment successful!');
                  fetchShipments();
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
      Alert.alert('Payment Cancelled', 'Your payment was not completed.');
    }
  };

  const getStatusBadge = (status: string) => {
    let bgColor = '#F3F4F6';
    let textColor = '#4B5563';
    switch (status) {
      case 'PENDING': bgColor = '#FEF3C7'; textColor = '#D97706'; break;
      case 'ASSIGNED': bgColor = '#DBEAFE'; textColor = '#2563EB'; break;
      case 'PICKED': bgColor = '#E0E7FF'; textColor = '#4F46E5'; break;
      case 'IN_TRANSIT': bgColor = '#FCE7F3'; textColor = '#DB2777'; break;
      case 'DELIVERED': bgColor = '#D1FAE5'; textColor = '#059669'; break;
      case 'CANCELLED': bgColor = '#FEE2E2'; textColor = '#DC2626'; break;
    }
    return (
      <View style={[styles.badge, { backgroundColor: bgColor }]}>
        <Text style={[styles.badgeText, { color: textColor }]}>{status}</Text>
      </View>
    );
  };

  const renderItem = ({ item }: { item: any }) => {
    const statuses = ['PENDING', 'ASSIGNED', 'PICKED', 'IN_TRANSIT', 'DELIVERED'];
    const currentIndex = statuses.indexOf(item.status);
    return (
      <TouchableOpacity style={styles.glassCard}>
        <View style={styles.cardHeader}>
          <View>
            <View style={styles.routeContainer}>
              <Text style={styles.routeCity}>{item.pickupCity || 'Origin'}</Text>
              <Text style={styles.routeArrow}> → </Text>
              <Text style={styles.routeCity}>{item.dropCity || item.destination}</Text>
            </View>
            <Text style={styles.trackingNumber}>{item.trackingNumber || `#${item.id?.substring(0,8)}`}</Text>
          </View>
          {getStatusBadge(item.status)}
        </View>
        
        {currentIndex >= 0 && (
          <View style={styles.stepperContainer}>
            {statuses.map((s, idx) => (
              <React.Fragment key={s}>
                <View style={[styles.stepDot, currentIndex >= idx ? styles.stepDotActive : null]} />
                {idx < statuses.length - 1 && (
                  <View style={[styles.stepLine, currentIndex > idx ? styles.stepLineActive : null]} />
                )}
              </React.Fragment>
            ))}
          </View>
        )}

        <View style={styles.cardFooter}>
          <View>
            <Text style={styles.detailText}>ETA: {item.estimatedDelivery ? new Date(item.estimatedDelivery).toLocaleDateString() : '—'}</Text>
            <Text style={styles.costText}>₹{item.estimatedCost || '0.00'}</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {item.paymentStatus === 'PENDING' && item.razorpayOrderId && item.status !== 'CANCELLED' && (
              <TouchableOpacity
                style={{ backgroundColor: '#EEF2FF', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 }}
                onPress={() => handlePayNow(item)}
              >
                <Text style={{ color: '#4F46E5', fontSize: 12, fontWeight: '600' }}>Pay Now</Text>
              </TouchableOpacity>
            )}
            {['PENDING', 'ASSIGNED'].includes(item.status) && (
              <TouchableOpacity
                style={{ backgroundColor: '#FEE2E2', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 }}
                onPress={() => {
                  setCancellingShipment(item);
                  setCancelReason('');
                  setCancelModalVisible(true);
                }}
              >
                <Text style={{ color: '#DC2626', fontSize: 12, fontWeight: '600' }}>Cancel</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <>
      <FlatList
        data={shipments.filter((s: any) => ['PENDING','ASSIGNED','PICKED','IN_TRANSIT'].includes(s.status))}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderItem}
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No active shipments</Text>
          </View>
        }
      />

      <Modal visible={cancelModalVisible} transparent animationType="slide">
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 20 }}>
          <View style={{ backgroundColor: '#FFF', width: '100%', padding: 24, borderRadius: 16 }}>
            <Text style={{ fontSize: 18, fontWeight: '700', marginBottom: 12 }}>Cancel Shipment</Text>
            <Text style={{ color: '#475569', marginBottom: 16 }}>Are you sure you want to cancel {cancellingShipment?.trackingNumber || 'this shipment'}?</Text>
            
            <TextInput
              style={[styles.input, { height: 100, textAlignVertical: 'top', marginBottom: 20 }]}
              placeholder="Reason for cancellation..."
              value={cancelReason}
              onChangeText={setCancelReason}
              multiline
              placeholderTextColor="#94A3B8"
            />
            
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <TouchableOpacity style={{ flex: 1, padding: 14, backgroundColor: '#F1F5F9', borderRadius: 12, alignItems: 'center' }} onPress={() => setCancelModalVisible(false)}>
                <Text style={{ fontWeight: '600', color: '#475569' }}>Close</Text>
              </TouchableOpacity>
              <TouchableOpacity style={{ flex: 1, padding: 14, backgroundColor: '#DC2626', borderRadius: 12, alignItems: 'center' }} onPress={handleCancelShipment}>
                <Text style={{ fontWeight: '600', color: '#FFF' }}>Confirm Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}
