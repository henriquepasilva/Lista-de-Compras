import { Feather } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors } from '../styles/colors';
import { ShoppingItemType } from '../types/shopping';

type Props = {
  item: ShoppingItemType;
  onToggle: () => void;
  onDelete: () => void;
};

export default function ShoppingItem({ item, onToggle, onDelete }: Props) {
  return (
    <View style={styles.card}>
      <TouchableOpacity onPress={onToggle} style={styles.left}>
        <View style={[styles.checkbox, item.checked && styles.checkboxActive]}>
          {item.checked && <Feather name="check" size={16} color="#fff" />}
        </View>

        <View>
          <Text style={[styles.name, item.checked && styles.checkedText]}>
            {item.name}
          </Text>
          <Text style={styles.quantity}>Quantidade: {item.quantity}</Text>
        </View>
      </TouchableOpacity>

      <TouchableOpacity onPress={onDelete} style={styles.deleteButton}>
        <Feather name="trash-2" size={20} color={colors.red} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: 18,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  checkbox: {
    width: 26,
    height: 26,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: colors.accent,
    marginRight: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxActive: {
    backgroundColor: colors.green,
    borderColor: colors.green,
  },
  name: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  checkedText: {
    textDecorationLine: 'line-through',
    color: colors.muted,
  },
  quantity: {
    color: colors.muted,
    fontSize: 13,
    marginTop: 3,
  },
  deleteButton: {
    padding: 8,
  },
});