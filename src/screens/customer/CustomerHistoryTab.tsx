import React from 'react';
import { View, Text, FlatList, TouchableOpacity } from 'react-native';
import { styles } from './CustomerStyles';

export default function CustomerHistoryTab({ shipments }: any) {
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

        <View style={styles.cardFooter}>
          <View>
            <Text style={styles.detailText}>ETA: {item.estimatedDelivery ? new Date(item.estimatedDelivery).toLocaleDateString() : '—'}</Text>
            <Text style={styles.costText}>₹{item.estimatedCost || '0.00'}</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <FlatList
      data={shipments.filter((s: any) => ['DELIVERED', 'CANCELLED'].includes(s.status))}
      keyExtractor={(item) => item.id.toString()}
      renderItem={renderItem}
      contentContainerStyle={styles.listContainer}
      showsVerticalScrollIndicator={false}
      ListEmptyComponent={
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No past history</Text>
        </View>
      }
    />
  );
}
