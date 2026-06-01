import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, SafeAreaView } from 'react-native';

export const LandingScreen = ({ navigation }: any) => {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.logoText}>EasyRoute</Text>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>Mobile V2</Text>
          </View>
        </View>

        <View style={styles.heroSection}>
          <Text style={styles.title}>Next-Gen Logistics,{"\n"}Now in Your Pocket.</Text>
          <Text style={styles.subtitle}>
            Manage shipments, verify fleets, and track deliveries in real-time with our Native Mobile application.
          </Text>
        </View>

        <View style={styles.features}>
          <FeatureItem icon="🚚" title="Real-time Tracking" desc="Track your shipments live." />
          <FeatureItem icon="⚡" title="Instant Payouts" desc="Accept rate cards & get paid fast." />
          <FeatureItem icon="🛡️" title="Verified Fleet" desc="Secure onboarding for all partners." />
        </View>

        <View style={styles.footer}>
          <TouchableOpacity 
            style={styles.primaryButton} 
            onPress={() => navigation.navigate('Login')}
          >
            <Text style={styles.primaryButtonText}>Get Started / Login</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
};

const FeatureItem = ({ icon, title, desc }: any) => (
  <View style={styles.featureItem}>
    <Text style={styles.featureIcon}>{icon}</Text>
    <View>
      <Text style={styles.featureTitle}>{title}</Text>
      <Text style={styles.featureDesc}>{desc}</Text>
    </View>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'hsl(210, 20%, 98%)',
  },
  content: {
    flex: 1,
    padding: 24,
    justifyContent: 'space-between',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 20,
  },
  logoText: {
    fontSize: 28,
    fontWeight: '800',
    color: 'hsl(250, 75%, 55%)',
    letterSpacing: -1,
  },
  badge: {
    backgroundColor: 'hsla(250, 75%, 55%, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'hsla(250, 75%, 55%, 0.2)',
  },
  badgeText: {
    color: 'hsl(250, 75%, 55%)',
    fontSize: 12,
    fontWeight: '600',
  },
  heroSection: {
    marginTop: 40,
  },
  title: {
    fontSize: 40,
    fontWeight: '800',
    color: '#0F172A',
    lineHeight: 48,
    marginBottom: 16,
  },
  subtitle: {
    fontSize: 16,
    color: '#64748B',
    lineHeight: 24,
  },
  features: {
    gap: 20,
    marginTop: 40,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  featureIcon: {
    fontSize: 32,
    marginRight: 16,
  },
  featureTitle: {
    color: '#0F172A',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  featureDesc: {
    color: '#64748B',
    fontSize: 14,
  },
  footer: {
    marginBottom: 20,
  },
  primaryButton: {
    backgroundColor: 'hsl(250, 75%, 55%)',
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: 'hsl(250, 75%, 55%)',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
});
