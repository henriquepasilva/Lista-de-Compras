import { Feather } from '@expo/vector-icons';
import {
    addDoc,
    collection,
    deleteDoc,
    doc,
    onSnapshot,
    orderBy,
    query,
    serverTimestamp,
    updateDoc,
} from 'firebase/firestore';
import React, { useEffect, useMemo, useState } from 'react';
import {
    Alert,
    FlatList,
    Keyboard,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import ShoppingItem from '../components/ShoppingItems';
import { db } from '../services/firebase';
import { colors } from '../styles/colors';
import { ShoppingItemType } from '../types/shopping';

const SHARED_LIST_ID = 'lista-henrique-namorada';

export default function HomeScreen() {
  const [items, setItems] = useState<ShoppingItemType[]>([]);
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [loading, setLoading] = useState(true);

  const itemsRef = collection(
    db,
    'shoppingLists',
    SHARED_LIST_ID,
    'items'
  );

  useEffect(() => {
    const q = query(itemsRef, orderBy('createdAt', 'desc'));

    const unsubscribe = onSnapshot(
      q,
      snapshot => {
        const data: ShoppingItemType[] = snapshot.docs.map(docSnap => ({
          id: docSnap.id,
          ...(docSnap.data() as Omit<ShoppingItemType, 'id'>),
        }));

        setItems(data);
        setLoading(false);
      },
      error => {
        console.log(error);
        setLoading(false);
        Alert.alert('Erro', 'Não foi possível carregar a lista.');
      }
    );

    return unsubscribe;
  }, []);

  const totalItems = items.length;
  const boughtItems = useMemo(
    () => items.filter(item => item.checked).length,
    [items]
  );

  async function handleAddItem() {
    const trimmedName = name.trim();

    if (!trimmedName) {
      Alert.alert('Atenção', 'Escreve o nome do produto.');
      return;
    }

    const parsedQuantity = Number(quantity);

    if (!parsedQuantity || parsedQuantity <= 0) {
      Alert.alert('Atenção', 'A quantidade tem de ser válida.');
      return;
    }

    try {
      await addDoc(itemsRef, {
        name: trimmedName,
        quantity: parsedQuantity,
        checked: false,
        createdAt: serverTimestamp(),
      });

      setName('');
      setQuantity('1');
      Keyboard.dismiss();
    } catch (error) {
      console.log(error);
      Alert.alert('Erro', 'Não foi possível adicionar o produto.');
    }
  }

  async function handleToggleItem(item: ShoppingItemType) {
    try {
      const itemRef = doc(
        db,
        'shoppingLists',
        SHARED_LIST_ID,
        'items',
        item.id
      );

      await updateDoc(itemRef, {
        checked: !item.checked,
      });
    } catch (error) {
      console.log(error);
      Alert.alert('Erro', 'Não foi possível atualizar o produto.');
    }
  }

  async function handleDeleteItem(itemId: string) {
    try {
      const itemRef = doc(
        db,
        'shoppingLists',
        SHARED_LIST_ID,
        'items',
        itemId
      );

      await deleteDoc(itemRef);
    } catch (error) {
      console.log(error);
      Alert.alert('Erro', 'Não foi possível remover o produto.');
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Lista de Compras</Text>
            <Text style={styles.subtitle}>
              Sincronizada entre os dois telemóveis
            </Text>
          </View>

          <View style={styles.iconBox}>
            <Feather name="shopping-bag" size={24} color={colors.accent} />
          </View>
        </View>

        <View style={styles.statsCard}>
          <Text style={styles.statsText}>
            {boughtItems}/{totalItems} comprados
          </Text>
          <Text style={styles.statsMuted}>
            As alterações aparecem em tempo real.
          </Text>
        </View>

        <View style={styles.formCard}>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Ex: Leite"
            placeholderTextColor={colors.muted}
            style={styles.input}
          />

          <View style={styles.row}>
            <TextInput
              value={quantity}
              onChangeText={setQuantity}
              keyboardType="numeric"
              placeholder="Qtd"
              placeholderTextColor={colors.muted}
              style={[styles.input, styles.quantityInput]}
            />

            <TouchableOpacity style={styles.addButton} onPress={handleAddItem}>
              <Feather name="plus" size={22} color="#fff" />
              <Text style={styles.addButtonText}>Adicionar</Text>
            </TouchableOpacity>
          </View>
        </View>

        <FlatList
          data={items}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Text style={styles.emptyTitle}>
                {loading ? 'A carregar...' : 'Lista vazia'}
              </Text>
              {!loading && (
                <Text style={styles.emptyText}>
                  Adiciona o primeiro produto à tua lista.
                </Text>
              )}
            </View>
          }
          renderItem={({ item }) => (
            <ShoppingItem
              item={item}
              onToggle={() => handleToggleItem(item)}
              onDelete={() => handleDeleteItem(item.id)}
            />
          )}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    color: colors.text,
    fontSize: 28,
    fontWeight: '800',
  },
  subtitle: {
    color: colors.muted,
    fontSize: 14,
    marginTop: 4,
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  statsCard: {
    backgroundColor: colors.cardSoft,
    borderRadius: 20,
    padding: 18,
    marginTop: 24,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statsText: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '800',
  },
  statsMuted: {
    color: colors.muted,
    marginTop: 4,
  },
  formCard: {
    backgroundColor: colors.card,
    borderRadius: 22,
    padding: 16,
    marginTop: 18,
    borderWidth: 1,
    borderColor: colors.border,
  },
  input: {
    backgroundColor: colors.background,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
    fontSize: 15,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
  },
  quantityInput: {
    width: 80,
  },
  addButton: {
    flex: 1,
    backgroundColor: colors.accent,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  addButtonText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 15,
  },
  list: {
    paddingTop: 18,
    paddingBottom: 30,
  },
  emptyBox: {
    alignItems: 'center',
    marginTop: 60,
  },
  emptyTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '800',
  },
  emptyText: {
    color: colors.muted,
    marginTop: 6,
    textAlign: 'center',
  },
});