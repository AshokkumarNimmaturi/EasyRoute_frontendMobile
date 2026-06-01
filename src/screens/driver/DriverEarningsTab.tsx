import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { apiV1 } from '../../api/config';
import { FontAwesome5 } from '@expo/vector-icons';

const DriverEarningsTab = () => {
  const [loading, setLoading] = useState(true);
  const [deliveredJobs, setDeliveredJobs] = useState<any[]>([]);

  useEffect(() => {
    fetchJobs();
  }, []);

  const fetchJobs = async () => {
    try {
      const response = await apiV1.get('/shipments');
      const allJobs = response.data?.data || [];
      const delivered = allJobs.filter((j: any) => j.status === 'DELIVERED');
      setDeliveredJobs(delivered);
    } catch (error) {
      console.error('Error fetching jobs:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatINR = (amount: number) => `₹${Math.round(amount).toLocaleString('en-IN')}`;

  const grossEarnings = deliveredJobs.reduce((acc, j) => acc + (j.estimatedCost || 0), 0);
  const platformFee = grossEarnings * 0.15;
  const netEarnings = grossEarnings - platformFee;
  const pendingPayout = 0; // Fetched from payout history API in future

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#6366f1" />
      </View>
    );
  }

  const renderSummaryCard = (title: string, value: string, color: string, icon: string) => (
    <View style={[styles.summaryCard, { borderTopColor: color }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
        <Text style={{ fontSize: 16, marginRight: 8 }}>{icon}</Text>
        <Text style={[styles.summaryValue, { color }]}>{value}</Text>
      </View>
      <Text style={styles.summaryTitle}>{title}</Text>
    </View>
  );

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      
      {/* Summary Grid */}
      <View style={styles.summaryGrid}>
        {renderSummaryCard('Gross Earnings', formatINR(grossEarnings), '#10b981', '💵')}
        {renderSummaryCard('Platform Fee (15%)', formatINR(platformFee), '#f59e0b', '🏦')}
        {renderSummaryCard('Net Payout', formatINR(netEarnings), '#6366f1', '💰')}
        {renderSummaryCard('Pending Payout', formatINR(pendingPayout), '#ef4444', '💳')}
      </View>

      <Text style={styles.sectionTitle}>Delivered Jobs Breakdown</Text>

      {deliveredJobs.length === 0 ? (
        <View style={styles.emptyContainer}>
          <FontAwesome5 name="award" size={48} color="#cbd5e1" style={{ marginBottom: 16 }} />
          <Text style={styles.emptyText}>No completed deliveries yet.</Text>
          <Text style={styles.emptySubText}>Earn your first badge by completing a trip!</Text>
        </View>
      ) : (
        <View style={styles.tableCard}>
          {deliveredJobs.map((job, index) => {
            const gross = job.estimatedCost || 0;
            const fee = gross * 0.15;
            const net = gross - fee;

            return (
              <View key={job.id} style={[styles.tableRow, index === deliveredJobs.length - 1 && styles.tableRowLast]}>
                <View style={styles.rowHeader}>
                  <Text style={styles.jobId}>#{job.trackingNumber || job.id.substring(0, 8)}</Text>
                  <Text style={styles.weightText}>{job.totalWeightKg} kg</Text>
                </View>

                <View style={styles.routeRow}>
                  <Text style={styles.routeText}>{job.pickupCity}</Text>
                  <FontAwesome5 name="arrow-right" size={10} color="#94a3b8" style={{ marginHorizontal: 6 }} />
                  <Text style={styles.routeText}>{job.dropCity}</Text>
                </View>

                <View style={styles.financialRow}>
                  <View style={styles.finCol}>
                    <Text style={styles.finLabel}>Gross</Text>
                    <Text style={styles.finValue}>{formatINR(gross)}</Text>
                  </View>
                  <View style={styles.finCol}>
                    <Text style={styles.finLabel}>Fee</Text>
                    <Text style={[styles.finValue, { color: '#f59e0b' }]}>-{formatINR(fee)}</Text>
                  </View>
                  <View style={[styles.finCol, { alignItems: 'flex-end' }]}>
                    <Text style={styles.finLabel}>Net</Text>
                    <Text style={[styles.finValue, { color: '#10b981', fontWeight: 'bold' }]}>{formatINR(net)}</Text>
                  </View>
                </View>
              </View>
            );
          })}

          <View style={styles.tableFooter}>
            <View style={styles.footerRow}>
              <Text style={styles.footerLabel}>Total ({deliveredJobs.length} trips)</Text>
              <Text style={styles.footerValue}>{formatINR(grossEarnings)}</Text>
            </View>
            <View style={styles.footerRow}>
              <Text style={styles.footerLabel}>Total Fees</Text>
              <Text style={[styles.footerValue, { color: '#f59e0b' }]}>-{formatINR(platformFee)}</Text>
            </View>
            <View style={[styles.footerRow, { marginTop: 4, borderTopWidth: 1, borderTopColor: '#e2e8f0', paddingTop: 8 }]}>
              <Text style={[styles.footerLabel, { fontWeight: 'bold' }]}>Total Earnings</Text>
              <Text style={[styles.footerValue, { color: '#10b981', fontWeight: 'bold', fontSize: 16 }]}>{formatINR(netEarnings)}</Text>
            </View>
          </View>
        </View>
      )}

    </ScrollView>
  );
};

const styles = StyleSheet.create({
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  container: { flex: 1, backgroundColor: '#f8fafc' },
  content: { padding: 16, paddingBottom: 40 },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  summaryCard: {
    width: '48%',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderTopWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  summaryValue: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  summaryTitle: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '500',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 12,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  emptyText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#475569',
    marginBottom: 4,
  },
  emptySubText: {
    fontSize: 13,
    color: '#94a3b8',
  },
  tableCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    overflow: 'hidden',
  },
  tableRow: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  tableRowLast: {
    borderBottomWidth: 0,
  },
  rowHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  jobId: {
    fontSize: 12,
    fontFamily: 'monospace',
    color: '#64748b',
  },
  weightText: {
    fontSize: 12,
    color: '#64748b',
  },
  routeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  routeText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1e293b',
  },
  financialRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#f8fafc',
    padding: 10,
    borderRadius: 8,
  },
  finCol: {
    flex: 1,
  },
  finLabel: {
    fontSize: 11,
    color: '#94a3b8',
    marginBottom: 2,
  },
  finValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  tableFooter: {
    backgroundColor: '#f8fafc',
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  footerLabel: {
    fontSize: 13,
    color: '#475569',
  },
  footerValue: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1e293b',
  },
});

export default DriverEarningsTab;
