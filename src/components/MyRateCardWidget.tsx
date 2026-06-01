import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';

interface MyRateCardWidgetProps {
  roleColor?: string;
  roleBg?: string;
  rateData?: {
    baseFare?: number;
    commissionPercentage?: number;
    fixedFee?: number;
  };
}

const MyRateCardWidget: React.FC<MyRateCardWidgetProps> = ({ roleColor = '#10b981', roleBg = '#ecfdf5', rateData }) => {
  return (
    <View style={[styles.container, { backgroundColor: roleBg, borderColor: `${roleColor}40` }]}>
      <View style={styles.header}>
        <FontAwesome5 name="award" size={16} color={roleColor} style={styles.icon} />
        <Text style={[styles.title, { color: roleColor }]}>My Active Rate Card</Text>
      </View>
      
      <View style={styles.metricsContainer}>
        <View style={styles.metricItem}>
          <Text style={styles.metricLabel}>Base Fare</Text>
          <Text style={styles.metricValue}>₹{rateData?.baseFare ?? '--'}</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.metricItem}>
          <Text style={styles.metricLabel}>Commission</Text>
          <Text style={styles.metricValue}>{rateData?.commissionPercentage ?? '--'}%</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.metricItem}>
          <Text style={styles.metricLabel}>Fixed Fee</Text>
          <Text style={styles.metricValue}>₹{rateData?.fixedFee ?? '--'}</Text>
        </View>
      </View>

      <Text style={styles.footerText}>* This is your currently active rate card configuration for the platform.</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    marginBottom: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  icon: {
    marginRight: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
  },
  metricsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  metricItem: {
    flex: 1,
    alignItems: 'center',
  },
  metricLabel: {
    fontSize: 12,
    color: '#64748b',
    marginBottom: 4,
    fontWeight: '500',
  },
  metricValue: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1e293b',
  },
  divider: {
    width: 1,
    backgroundColor: '#cbd5e1',
    marginHorizontal: 10,
  },
  footerText: {
    fontSize: 11,
    color: '#94a3b8',
    fontStyle: 'italic',
  }
});

export default MyRateCardWidget;
