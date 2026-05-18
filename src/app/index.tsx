import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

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

import { db } from '../services/firebase';

const SHARED_LIST_ID = 'lista-henrique';

type ShoppingItem = {
  id: string;
  name: string;
  quantity: number;
  checked: boolean;
};

export default function HomeScreen() {
  const [items, setItems] = useState<ShoppingItem[]>([]);
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('1');

  const itemsRef = collection(
    db,
    'shoppingLists',
    SHARED_LIST_ID,
    'items'
  );

  useEffect(() => {
    const q = query(itemsRef, orderBy('createdAt', 'desc'));

    const unsubscribe = onSnapshot(q, snapshot => {
      const data: ShoppingItem[] = snapshot.docs.map(docSnap => ({
        id: docSnap.id,
        ...(docSnap.data() as Omit<ShoppingItem, 'id'>),
      }));

      setItems(data);
    });

    return unsubscribe;
  }, []);

  async function handleAddItem() {
    if (!name.trim()) {
      Alert.alert('Erro', 'Escreve um produto.');
      return;
    }

    await addDoc(itemsRef, {
      name,
      quantity: Number(quantity),
      checked: false,
      createdAt: serverTimestamp(),
    });

    setName('');
    setQuantity('1');
  }

  async function handleToggle(item: ShoppingItem) {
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
  }

  async function handleDelete(itemId: string) {
    const itemRef = doc(
      db,
      'shoppingLists',
      SHARED_LIST_ID,
      'items',
      itemId
    );

    await deleteDoc(itemRef);
  }

  const bought = useMemo(
    () => items.filter(i => i.checked).length,
    [items]
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Lista de Compras</Text>

      <Text style={styles.subtitle}>
        {bought}/{items.length} comprados
      </Text>

      <View style={styles.form}>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Produto"
          placeholderTextColor="#94A3B8"
          style={styles.input}
        />

        <TextInput
          value={quantity}
          onChangeText={setQuantity}
          placeholder="Qtd"
          placeholderTextColor="#94A3B8"
          keyboardType="numeric"
          style={styles.input}
        />

        <TouchableOpacity
          style={styles.button}
          onPress={handleAddItem}
        >
          <Text style={styles.buttonText}>Adicionar</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={items}
        keyExtractor={item => item.id}
        contentContainerStyle={{ paddingTop: 20 }}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <TouchableOpacity
              style={{ flex: 1 }}
              onPress={() => handleToggle(item)}
            >
              <Text
                style={[
                  styles.itemName,
                  item.checked && styles.checked,
                ]}
              >
                {item.name} ({item.quantity})
              </Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => handleDelete(item.id)}>
              <Text style={styles.delete}>✕</Text>
            </TouchableOpacity>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#09111F',
    paddingTop: 80,
    paddingHorizontal: 20,
  },
  title: {
    color: '#fff',
    fontSize: 34,
    fontWeight: '800',
  },
  subtitle: {
    color: '#94A3B8',
    marginTop: 8,
  },
  form: {
    marginTop: 24,
    gap: 12,
  },
  input: {
    backgroundColor: '#101A33',
    borderRadius: 16,
    padding: 14,
    color: '#fff',
  },
  button: {
    backgroundColor: '#38BDF8',
    padding: 16,
    borderRadius: 16,
    alignItems: 'center',
  },
  buttonText: {
    color: '#fff',
    fontWeight: '700',
  },
  card: {
    backgroundColor: '#101A33',
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  itemName: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  checked: {
    textDecorationLine: 'line-through',
    color: '#94A3B8',
  },
  delete: {
    color: '#EF4444',
    fontSize: 20,
    fontWeight: '700',
  },
});

