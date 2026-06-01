import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import AppDrawer from './AppDrawer';

interface MenuItem { title: string; key: string; icon: string; }

interface AppHeaderProps {
  onMenuPress?: (key: string) => void;
  menuItems?: MenuItem[];
}

const AppHeader: React.FC<AppHeaderProps> = ({ onMenuPress, menuItems }) => {
  const [drawerVisible, setDrawerVisible] = useState(false);

  return (
    <>
      <View style={styles.headerContainer}>
        <TouchableOpacity style={styles.hamburgerBtn} onPress={() => setDrawerVisible(true)}>
          <Text style={styles.hamburgerText}>☰</Text>
        </TouchableOpacity>
        <Text style={styles.logoText}>EasyRoute</Text>
        <View style={styles.rightPlaceholder} />
      </View>
      <AppDrawer visible={drawerVisible} onClose={() => setDrawerVisible(false)} onMenuPress={onMenuPress} menuItems={menuItems} />
    </>
  );
};

const styles = StyleSheet.create({
  headerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 15,
    paddingVertical: 15,
    backgroundColor: 'rgba(255, 255, 255, 0.75)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.5)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 3,
    zIndex: 10,
  },
  hamburgerBtn: {
    padding: 5,
  },
  hamburgerText: {
    fontSize: 24,
    color: '#334155',
  },
  logoText: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#4f46e5',
  },
  rightPlaceholder: {
    width: 30, // to balance the hamburger icon for center alignment
  },
});

export default AppHeader;
