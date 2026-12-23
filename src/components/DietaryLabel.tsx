import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface DietaryLabelProps {
  isSpicy?: boolean;
  isVegetarian?: boolean;
}

const DietaryLabel = ({
  isSpicy = false,
  isVegetarian = false,
}: DietaryLabelProps) => {
  if (isSpicy) {
    return (
      <View style={[styles.badge, styles.spicyBadge]}>
        <Text style={styles.badgeText}>PEDAS</Text>
      </View>
    );
  }

  if (isVegetarian) {
    return (
      <View style={[styles.badge, styles.vegetarianBadge]}>
        <Text style={styles.badgeText}>VEG</Text>
      </View>
    );
  }

  return null;
};

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  spicyBadge: {
    backgroundColor: '#ef4444',
  },
  vegetarianBadge: {
    backgroundColor: '#10b981',
  },
  badgeText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: 'bold',
  },
});

export default DietaryLabel;
