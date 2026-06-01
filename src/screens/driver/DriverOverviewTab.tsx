import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Dimensions } from 'react-native';
import { apiV1 } from '../../api/config';

const { width } = Dimensions.get('window');

const DriverOverviewTab = () => {
  const [loading, setLoading] = useState(true);
  const [jobs, setJobs] = useState<any[]>([]);
  const [trucks, setTrucks] = useState<any[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const jobsRes = await apiV1.get('/shipments');
        setJobs(jobsRes.data?.data || []);

        const trucksRes = await apiV1.get('/trucks/mine');
        setTrucks(trucksRes.data?.data || []);
      } catch (error) {
        console.error('Error fetching driver data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#6366f1" />
        <Text style={styles.loadingText}>Loading driver dashboard...</Text>
      </View>
    );
  }

  // Computed stats
  const totalTrips = jobs.filter((j) => j.status === 'DELIVERED').length;
  const activeJobs = jobs.filter(
    (j) => j.status === 'IN_TRANSIT' || j.status === 'ASSIGNED' || j.status === 'PICKED'
  ).length;
  const cancelledJobs = jobs.filter((j) => j.status === 'CANCELLED').length;
  const inTransitJobs = jobs.filter((j) => j.status === 'IN_TRANSIT').length;

  const grossEarnings = jobs
    .filter((j) => j.status === 'DELIVERED')
    .reduce((acc, j) => acc + (j.estimatedCost || 0), 0);
  const netEarnings = grossEarnings * 0.9;
  const pendingPayout = 0; // Fetched from payout history API in future

  const formatINR = (amount: number) => `₹${Math.round(amount).toLocaleString('en-IN')}`;

  const renderStatCard = (emoji: string, label: string, value: string | number, color: string) => (
    <View style={[styles.statCard, { borderTopColor: color }]}>
      <View style={[styles.statIconContainer, { backgroundColor: `${color}15` }]}>
        <Text style={styles.statEmoji}>{emoji}</Text>
      </View>
      <View style={styles.statContent}>
        <Text style={[styles.statValue, { color }]}>{value}</Text>
        <Text style={styles.statLabel}>{label}</Text>
      </View>
    </View>
  );

  const renderStatusBreakdown = () => {
    const total = totalTrips + inTransitJobs + cancelledJobs || 1;
    const dPct = Math.round((totalTrips / total) * 100);
    const tPct = Math.round((inTransitJobs / total) * 100);
    const cPct = Math.round((cancelledJobs / total) * 100);

    return (
      <View style={styles.glassCard}>
        <Text style={styles.cardTitle}>Trip Status Breakdown</Text>
        <Text style={styles.cardSubtitle}>Distribution across all your jobs</Text>

        <View style={styles.barContainer}>
          {dPct > 0 && <View style={[styles.barSegment, { width: `${dPct}%`, backgroundColor: '#10b981' }]} />}
          {tPct > 0 && <View style={[styles.barSegment, { width: `${tPct}%`, backgroundColor: '#06b6d4' }]} />}
          {cPct > 0 && <View style={[styles.barSegment, { width: `${cPct}%`, backgroundColor: '#ef4444' }]} />}
          {dPct === 0 && tPct === 0 && cPct === 0 && <View style={[styles.barSegment, { width: '100%', backgroundColor: '#e2e8f0' }]} />}
        </View>

        <View style={styles.legendContainer}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#10b981' }]} />
            <Text style={styles.legendText}>Delivered: {totalTrips} ({dPct}%)</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#06b6d4' }]} />
            <Text style={styles.legendText}>In Transit: {inTransitJobs} ({tPct}%)</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#ef4444' }]} />
            <Text style={styles.legendText}>Cancelled: {cancelledJobs} ({cPct}%)</Text>
          </View>
        </View>
      </View>
    );
  };

  const renderDeductionsTable = () => {
    const platformFee = grossEarnings * 0.15;
    const finalPayout = grossEarnings - platformFee;

    return (
      <View style={styles.glassCard}>
        <Text style={styles.cardTitle}>Platform Deductions</Text>
        
        <View style={styles.tableRow}>
          <Text style={styles.tableLabel}>Gross Earnings (Delivered)</Text>
          <Text style={[styles.tableValue, { color: '#10b981' }]}>{formatINR(grossEarnings)}</Text>
        </View>
        <View style={styles.tableRow}>
          <Text style={styles.tableLabel}>Platform Fee (15%)</Text>
          <Text style={[styles.tableValue, { color: '#f59e0b' }]}>- {formatINR(platformFee)}</Text>
        </View>
        <View style={[styles.tableRow, styles.tableRowLast]}>
          <Text style={[styles.tableLabel, { fontWeight: 'bold' }]}>Net Payout (Your Earnings)</Text>
          <Text style={[styles.tableValue, { color: '#6366f1', fontWeight: 'bold', fontSize: 16 }]}>{formatINR(finalPayout)}</Text>
        </View>
      </View>
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.statsGrid}>
        {renderStatCard('🚛', 'Total Trips', totalTrips, '#6366f1')}
        {renderStatCard('🔄', 'Active Jobs', activeJobs, '#06b6d4')}
        {renderStatCard('💰', 'Est. Earnings', formatINR(netEarnings), '#10b981')}
        {renderStatCard('💳', 'Pending Payout', formatINR(pendingPayout), '#f59e0b')}
        {renderStatCard('⭐', 'Average Rating', '4.8 ⭐', '#f59e0b')}
        {renderStatCard('❌', 'Cancellations', cancelledJobs, '#ef4444')}
      </View>

      <Text style={styles.sectionTitle}>Financial Overview</Text>
      
      {renderStatusBreakdown()}
      {renderDeductionsTable()}

    </ScrollView>
  );
};

const styles = StyleSheet.create({
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 12, color: '#64748b', fontSize: 14 },
  container: { flex: 1, padding: 16 },
  content: { paddingBottom: 40 },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  statCard: {
    width: (width - 48) / 2,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    borderTopWidth: 3,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  statIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  statEmoji: { fontSize: 16 },
  statContent: { flex: 1 },
  statValue: { fontSize: 16, fontWeight: 'bold', marginBottom: 2 },
  statLabel: { fontSize: 11, color: '#64748b', fontWeight: '500' },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 12,
  },
  glassCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 5,
    elevation: 1,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 2,
  },
  cardSubtitle: {
    fontSize: 12,
    color: '#64748b',
    marginBottom: 16,
  },
  barContainer: {
    flexDirection: 'row',
    height: 22,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#e2e8f0',
    marginBottom: 16,
  },
  barSegment: {
    height: '100%',
  },
  legendContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 2,
    marginRight: 6,
  },
  legendText: {
    fontSize: 12,
    color: '#475569',
  },
  tableRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  tableRowLast: {
    borderBottomWidth: 0,
    paddingBottom: 0,
    paddingTop: 12,
  },
  tableLabel: {
    fontSize: 13,
    color: '#475569',
  },
  tableValue: {
    fontSize: 13,
    fontWeight: '600',
  },
});

export default DriverOverviewTab;
