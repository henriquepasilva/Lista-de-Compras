import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Keyboard,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';

import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';

import { db } from '../services/firebase';

import {
  ContinenteProduct,
  searchContinenteProducts,
} from '../services/productsApi';

const SHARED_LIST_ID = 'lista-henrique-namorada';

type Category =
  | 'Laticínios'
  | 'Carne'
  | 'Peixe'
  | 'Bebidas'
  | 'Limpeza'
  | 'Congelados'
  | 'Snacks'
  | 'Fruta'
  | 'Legumes'
  | 'Outros';

type ShoppingItem = {
  id: string;
  name: string;
  quantity: number;
  checked: boolean;
  category: Category;
  price: number;
  image?: string | null;
  url?: string | null;
  supermarket?: string | null;
  createdAt?: unknown;
};

type FavoriteItem = {
  id: string;
  name: string;
  category: Category;
  defaultQuantity: number;
  defaultPrice: number;
  image?: string | null;
  url?: string | null;
  supermarket?: string | null;
};

type SavedList = {
  id: string;
  name: string;
  savedAt?: any;
  total: number;
  itemsCount: number;
  items: Array<{
    name: string;
    quantity: number;
    price: number;
    category: Category;
    checked: boolean;
    image?: string | null;
    url?: string | null;
    supermarket?: string | null;
  }>;
};

type PurchaseHistoryItem = {
  id: string;
  finishedAt?: any;
  total: number;
  itemsCount: number;
  boughtCount: number;
  items: Array<{
    name: string;
    quantity: number;
    price: number;
    category: Category;
    checked: boolean;
    image?: string | null;
    url?: string | null;
    supermarket?: string | null;
  }>;
};

type IconName = keyof typeof MaterialCommunityIcons.glyphMap;

const categories: Category[] = [
  'Laticínios',
  'Carne',
  'Peixe',
  'Bebidas',
  'Limpeza',
  'Congelados',
  'Snacks',
  'Fruta',
  'Legumes',
  'Outros',
];

const categoryIcons: Record<Category, IconName> = {
  Laticínios: 'cow',
  Carne: 'food-steak',
  Peixe: 'fish',
  Bebidas: 'bottle-soda-classic-outline',
  Limpeza: 'spray-bottle',
  Congelados: 'snowflake',
  Snacks: 'cookie-outline',
  Fruta: 'fruit-cherries',
  Legumes: 'carrot',
  Outros: 'shopping-outline',
};

export default function HomeScreen() {
  const [items, setItems] = useState<ShoppingItem[]>([]);
  const [favorites, setFavorites] = useState<FavoriteItem[]>([]);
  const [savedLists, setSavedLists] = useState<SavedList[]>([]);
  const [purchaseHistory, setPurchaseHistory] = useState<PurchaseHistoryItem[]>(
    []
  );

  const [selectedFilter, setSelectedFilter] = useState<Category | 'Todos'>(
    'Todos'
  );

  const [showFavorites, setShowFavorites] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [showSavedListsModal, setShowSavedListsModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);

  const [searchText, setSearchText] = useState('');
  const [searchResults, setSearchResults] = useState<ContinenteProduct[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);

  const itemsRef = collection(db, 'shoppingLists', SHARED_LIST_ID, 'items');

  const favoritesRef = collection(
    db,
    'shoppingLists',
    SHARED_LIST_ID,
    'favorites'
  );

  const savedListsRef = collection(
    db,
    'shoppingLists',
    SHARED_LIST_ID,
    'savedLists'
  );

  const purchaseHistoryRef = collection(
    db,
    'shoppingLists',
    SHARED_LIST_ID,
    'purchaseHistory'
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

  useEffect(() => {
    const unsubscribe = onSnapshot(favoritesRef, snapshot => {
      const data: FavoriteItem[] = snapshot.docs.map(docSnap => ({
        id: docSnap.id,
        ...(docSnap.data() as Omit<FavoriteItem, 'id'>),
      }));

      setFavorites(data);
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    const q = query(savedListsRef, orderBy('savedAt', 'desc'));

    const unsubscribe = onSnapshot(q, snapshot => {
      const data: SavedList[] = snapshot.docs.map(docSnap => ({
        id: docSnap.id,
        ...(docSnap.data() as Omit<SavedList, 'id'>),
      }));

      setSavedLists(data);
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    const q = query(purchaseHistoryRef, orderBy('finishedAt', 'desc'));

    const unsubscribe = onSnapshot(q, snapshot => {
      const data: PurchaseHistoryItem[] = snapshot.docs.map(docSnap => ({
        id: docSnap.id,
        ...(docSnap.data() as Omit<PurchaseHistoryItem, 'id'>),
      }));

      setPurchaseHistory(data);
    });

    return unsubscribe;
  }, []);

  const filteredItems = useMemo(() => {
    if (selectedFilter === 'Todos') return items;
    return items.filter(item => item.category === selectedFilter);
  }, [items, selectedFilter]);

  const boughtItems = useMemo(
    () => items.filter(item => item.checked).length,
    [items]
  );

  const totalEstimated = useMemo(() => {
    return items.reduce((acc, item) => {
      return acc + Number(item.price || 0) * Number(item.quantity || 1);
    }, 0);
  }, [items]);

  const remainingTotal = useMemo(() => {
    return items
      .filter(item => !item.checked)
      .reduce((acc, item) => {
        return acc + Number(item.price || 0) * Number(item.quantity || 1);
      }, 0);
  }, [items]);

  const progress =
    items.length > 0 ? Math.round((boughtItems / items.length) * 100) : 0;

  function formatMoney(value: number) {
    return `${value.toFixed(2).replace('.', ',')}€`;
  }

  function formatFirebaseDate(value?: any) {
    if (!value?.toDate) return 'Data indisponível';

    const date = value.toDate();

    return date.toLocaleDateString('pt-PT', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  function getFavoriteId(itemName: string) {
    return itemName.toLowerCase().trim().replace(/\s+/g, '-');
  }

  function isFavorite(item: ShoppingItem) {
    const favoriteId = getFavoriteId(item.name);
    return favorites.some(fav => fav.id === favoriteId);
  }

  async function confirmAction(title: string, message: string) {
    if (Platform.OS === 'web') {
      const confirmFn = (globalThis as any).confirm;

      if (typeof confirmFn === 'function') {
        return confirmFn(`${title}\n\n${message}`);
      }
    }

    return new Promise<boolean>(resolve => {
      Alert.alert(title, message, [
        {
          text: 'Cancelar',
          style: 'cancel',
          onPress: () => resolve(false),
        },
        {
          text: 'Confirmar',
          style: 'destructive',
          onPress: () => resolve(true),
        },
      ]);
    });
  }

  function guessCategory(productName: string): Category {
    const lower = productName.toLowerCase();

    if (
      lower.includes('leite') ||
      lower.includes('iogurte') ||
      lower.includes('queijo') ||
      lower.includes('manteiga')
    ) {
      return 'Laticínios';
    }

    if (
      lower.includes('frango') ||
      lower.includes('carne') ||
      lower.includes('vaca') ||
      lower.includes('porco')
    ) {
      return 'Carne';
    }

    if (
      lower.includes('peixe') ||
      lower.includes('atum') ||
      lower.includes('salmão') ||
      lower.includes('bacalhau')
    ) {
      return 'Peixe';
    }

    if (
      lower.includes('água') ||
      lower.includes('agua') ||
      lower.includes('coca') ||
      lower.includes('sumo') ||
      lower.includes('bebida')
    ) {
      return 'Bebidas';
    }

    if (
      lower.includes('detergente') ||
      lower.includes('limpeza') ||
      lower.includes('lixívia') ||
      lower.includes('lava')
    ) {
      return 'Limpeza';
    }

    if (
      lower.includes('congelado') ||
      lower.includes('gelado') ||
      lower.includes('pizza')
    ) {
      return 'Congelados';
    }

    if (
      lower.includes('bolacha') ||
      lower.includes('chocolate') ||
      lower.includes('snack') ||
      lower.includes('batata frita')
    ) {
      return 'Snacks';
    }

    if (
      lower.includes('maçã') ||
      lower.includes('banana') ||
      lower.includes('laranja') ||
      lower.includes('fruta')
    ) {
      return 'Fruta';
    }

    if (
      lower.includes('cenoura') ||
      lower.includes('alface') ||
      lower.includes('tomate') ||
      lower.includes('legume')
    ) {
      return 'Legumes';
    }

    return 'Outros';
  }

  async function handleSearchProducts() {
    const trimmedSearch = searchText.trim();

    if (!trimmedSearch) {
      Alert.alert('Atenção', 'Escreve um produto para pesquisar.');
      return;
    }

    try {
      setSearchLoading(true);
      const products = await searchContinenteProducts(trimmedSearch);
      setSearchResults(products);
    } catch (error) {
      console.log(error);
      Alert.alert('Erro', 'Não foi possível pesquisar no Continente.');
    } finally {
      setSearchLoading(false);
    }
  }

  async function handleAddContinenteProduct(product: ContinenteProduct) {
    await addDoc(itemsRef, {
      name: product.name,
      quantity: 1,
      checked: false,
      category: guessCategory(product.name),
      price: Number(product.price || 0),
      image: product.image || null,
      url: product.url || null,
      supermarket: product.supermarket || 'Continente',
      createdAt: serverTimestamp(),
    });

    setSearchText('');
    setSearchResults([]);
    setShowSearchModal(false);
    Keyboard.dismiss();
  }

  async function handleToggleItem(item: ShoppingItem) {
    const itemRef = doc(db, 'shoppingLists', SHARED_LIST_ID, 'items', item.id);

    await updateDoc(itemRef, {
      checked: !item.checked,
    });
  }

  async function handleChangeQuantity(item: ShoppingItem, newQuantity: number) {
    if (newQuantity <= 0) {
      await handleDeleteItem(item.id);
      return;
    }

    const itemRef = doc(db, 'shoppingLists', SHARED_LIST_ID, 'items', item.id);

    await updateDoc(itemRef, {
      quantity: newQuantity,
    });
  }

  async function handleDeleteItem(itemId: string) {
    const itemRef = doc(db, 'shoppingLists', SHARED_LIST_ID, 'items', itemId);
    await deleteDoc(itemRef);
  }

  async function handleSaveFavorite(item: ShoppingItem) {
    const favoriteId = getFavoriteId(item.name);
    const favoriteRef = doc(
      db,
      'shoppingLists',
      SHARED_LIST_ID,
      'favorites',
      favoriteId
    );

    if (isFavorite(item)) {
      await deleteDoc(favoriteRef);
      return;
    }

    await setDoc(favoriteRef, {
      name: item.name,
      category: item.category,
      defaultQuantity: item.quantity,
      defaultPrice: item.price,
      image: item.image || null,
      url: item.url || null,
      supermarket: item.supermarket || null,
    });
  }

  async function handleAddFavoriteToList(favorite: FavoriteItem) {
    await addDoc(itemsRef, {
      name: favorite.name,
      quantity: favorite.defaultQuantity,
      checked: false,
      category: favorite.category,
      price: favorite.defaultPrice,
      image: favorite.image || null,
      url: favorite.url || null,
      supermarket: favorite.supermarket || null,
      createdAt: serverTimestamp(),
    });

    setShowFavorites(false);
  }

  async function handleSaveReusableList() {
    if (items.length === 0) {
      Alert.alert('Atenção', 'A lista está vazia.');
      return;
    }

    const confirmed = await confirmAction(
      'Guardar lista',
      'Queres guardar esta lista para a poderes reutilizar mais tarde?'
    );

    if (!confirmed) return;

    const listName = `Lista ${new Date().toLocaleDateString('pt-PT')}`;

    await addDoc(savedListsRef, {
      name: listName,
      savedAt: serverTimestamp(),
      total: totalEstimated,
      itemsCount: items.length,
      items: items.map(item => ({
        name: item.name,
        quantity: item.quantity,
        price: item.price,
        category: item.category,
        checked: false,
        image: item.image || null,
        url: item.url || null,
        supermarket: item.supermarket || null,
      })),
    });

    Alert.alert('Lista guardada', 'A lista foi guardada nas Listas Guardadas.');
  }

  async function handleUseSavedList(savedList: SavedList) {
    if (!savedList.items || savedList.items.length === 0) {
      Alert.alert('Atenção', 'Esta lista guardada não tem produtos.');
      return;
    }

    const confirmed = await confirmAction(
      'Usar lista guardada',
      'Queres copiar esta lista para o carrinho atual?'
    );

    if (!confirmed) return;

    const batch = writeBatch(db);

    savedList.items.forEach(item => {
      const newItemRef = doc(itemsRef);

      batch.set(newItemRef, {
        name: item.name,
        quantity: item.quantity,
        checked: false,
        category: item.category,
        price: item.price,
        image: item.image || null,
        url: item.url || null,
        supermarket: item.supermarket || null,
        createdAt: serverTimestamp(),
      });
    });

    await batch.commit();

    setShowSavedListsModal(false);
    Alert.alert('Lista adicionada', 'A lista foi copiada para o carrinho.');
  }

  async function handleDeleteSavedList(savedListId: string) {
    const confirmed = await confirmAction(
      'Apagar lista guardada',
      'Tens a certeza que queres apagar esta lista guardada?'
    );

    if (!confirmed) return;

    const savedListRef = doc(
      db,
      'shoppingLists',
      SHARED_LIST_ID,
      'savedLists',
      savedListId
    );

    await deleteDoc(savedListRef);
  }

  async function handleFinishPurchase() {
    if (items.length === 0) {
      Alert.alert('Atenção', 'A lista está vazia.');
      return;
    }

    const confirmed = await confirmAction(
      'Finalizar compra',
      'Queres guardar esta compra no histórico e limpar o carrinho?'
    );

    if (!confirmed) return;

    await addDoc(purchaseHistoryRef, {
      finishedAt: serverTimestamp(),
      total: totalEstimated,
      itemsCount: items.length,
      boughtCount: boughtItems,
      items: items.map(item => ({
        name: item.name,
        quantity: item.quantity,
        price: item.price,
        category: item.category,
        checked: item.checked,
        image: item.image || null,
        url: item.url || null,
        supermarket: item.supermarket || null,
      })),
    });

    const snapshot = await getDocs(itemsRef);
    const batch = writeBatch(db);

    snapshot.docs.forEach(docSnap => {
      batch.delete(docSnap.ref);
    });

    await batch.commit();

    Alert.alert('Compra finalizada', 'A compra foi guardada no histórico.');
  }

  async function handleClearAll() {
    if (items.length === 0) {
      Alert.alert('Atenção', 'A lista já está vazia.');
      return;
    }

    const confirmed = await confirmAction(
      'Apagar carrinho',
      'Tens a certeza que queres apagar todos os produtos sem guardar?'
    );

    if (!confirmed) return;

    const snapshot = await getDocs(itemsRef);
    const batch = writeBatch(db);

    snapshot.docs.forEach(docSnap => {
      batch.delete(docSnap.ref);
    });

    await batch.commit();
  }

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View>
            <Text style={styles.kicker}>Compras partilhadas</Text>
            <Text style={styles.title}>Lista de Compras</Text>
          </View>

          <View style={styles.logo}>
            <Feather name="shopping-bag" size={25} color="#38BDF8" />
          </View>
        </View>

        <View style={styles.heroCard}>
          <View style={styles.heroTop}>
            <View>
              <Text style={styles.heroLabel}>Total estimado</Text>
              <Text style={styles.heroValue}>{formatMoney(totalEstimated)}</Text>
            </View>

            <View style={styles.remainingBox}>
              <Text style={styles.remainingLabel}>Por comprar</Text>
              <Text style={styles.remainingValue}>
                {formatMoney(remainingTotal)}
              </Text>
            </View>
          </View>

          <View style={styles.progressInfo}>
            <Text style={styles.progressText}>
              {boughtItems}/{items.length} produtos no carrinho
            </Text>
            <Text style={styles.progressText}>{progress}%</Text>
          </View>

          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${progress}%` }]} />
          </View>
        </View>

        <TouchableOpacity
          style={styles.continenteButton}
          onPress={() => setShowSearchModal(true)}
        >
          <MaterialCommunityIcons name="magnify" size={22} color="#FFFFFF" />
          <Text style={styles.continenteButtonText}>
            Pesquisar produto no Continente
          </Text>
        </TouchableOpacity>

        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={() => setShowFavorites(true)}
          >
            <Feather name="star" size={18} color="#FACC15" />
            <Text style={styles.secondaryButtonText}>Favoritos</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryButtonNoMargin}
            onPress={() => setShowSavedListsModal(true)}
          >
            <Feather name="copy" size={18} color="#38BDF8" />
            <Text style={styles.secondaryButtonText}>Listas guardadas</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={handleSaveReusableList}
          >
            <Feather name="save" size={18} color="#22C55E" />
            <Text style={styles.secondaryButtonText}>Guardar lista</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryButtonNoMargin}
            onPress={() => setShowHistoryModal(true)}
          >
            <Feather name="clock" size={18} color="#38BDF8" />
            <Text style={styles.secondaryButtonText}>Histórico</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={handleFinishPurchase}
          >
            <Feather name="check-circle" size={18} color="#22C55E" />
            <Text style={styles.secondaryButtonText}>Finalizar compra</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.dangerButtonNoMargin}
            onPress={handleClearAll}
          >
            <Feather name="trash-2" size={18} color="#EF4444" />
            <Text style={styles.dangerButtonText}>Limpar carrinho</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.sectionTitle}>Filtrar por categoria</Text>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.categoriesScroll}
        >
          {(['Todos', ...categories] as Array<Category | 'Todos'>).map(cat => {
            const active = selectedFilter === cat;

            return (
              <TouchableOpacity
                key={cat}
                onPress={() => setSelectedFilter(cat)}
                style={[styles.filterChip, active && styles.filterChipActive]}
              >
                <Text
                  style={[styles.filterText, active && styles.filterTextActive]}
                >
                  {cat}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <View style={styles.list}>
          {filteredItems.length === 0 ? (
            <View style={styles.emptyBox}>
              <Feather name="shopping-cart" size={34} color="#38BDF8" />
              <Text style={styles.emptyTitle}>Carrinho vazio</Text>
              <Text style={styles.emptyText}>
                Pesquisa um produto no Continente para começar.
              </Text>
            </View>
          ) : (
            filteredItems.map(item => (
              <View key={item.id} style={styles.card}>
                <TouchableOpacity
                  style={[
                    styles.checkBox,
                    item.checked && styles.checkBoxActive,
                  ]}
                  onPress={() => handleToggleItem(item)}
                >
                  {item.checked && (
                    <Feather name="check" size={18} color="#FFFFFF" />
                  )}
                </TouchableOpacity>

                {item.image ? (
                  <Image source={{ uri: item.image }} style={styles.itemImage} />
                ) : null}

                <View style={styles.itemContent}>
                  <Text
                    style={[
                      styles.itemName,
                      item.checked && styles.itemChecked,
                    ]}
                  >
                    {item.name}
                  </Text>

                  <Text style={styles.itemMeta}>
                    {item.category} • {formatMoney(item.price || 0)}
                  </Text>

                  <View style={styles.quantityRow}>
                    <TouchableOpacity
                      style={styles.quantityButton}
                      onPress={() =>
                        handleChangeQuantity(
                          item,
                          Number(item.quantity || 1) - 1
                        )
                      }
                    >
                      <Feather name="minus" size={16} color="#FFFFFF" />
                    </TouchableOpacity>

                    <Text style={styles.quantityText}>
                      Qtd: {Number(item.quantity || 1)}
                    </Text>

                    <TouchableOpacity
                      style={styles.quantityButton}
                      onPress={() =>
                        handleChangeQuantity(
                          item,
                          Number(item.quantity || 1) + 1
                        )
                      }
                    >
                      <Feather name="plus" size={16} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>

                  <Text style={styles.itemTotal}>
                    Total:{' '}
                    {formatMoney((item.price || 0) * (item.quantity || 1))}
                  </Text>
                </View>

                <View style={styles.itemActions}>
                  <TouchableOpacity
                    style={styles.iconAction}
                    onPress={() => handleSaveFavorite(item)}
                  >
                    <MaterialCommunityIcons
                      name={isFavorite(item) ? 'star' : 'star-outline'}
                      size={21}
                      color="#FACC15"
                    />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.iconAction}
                    onPress={() => handleDeleteItem(item.id)}
                  >
                    <Feather name="trash-2" size={18} color="#EF4444" />
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}
        </View>

        <View style={styles.bottomSpace} />
      </ScrollView>

      <Modal visible={showSearchModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCardLarge}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Pesquisar no Continente</Text>

              <TouchableOpacity onPress={() => setShowSearchModal(false)}>
                <Feather name="x" size={24} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <View style={styles.searchRow}>
              <TextInput
                value={searchText}
                onChangeText={setSearchText}
                placeholder="Ex: leite, coca cola, arroz..."
                placeholderTextColor="#64748B"
                style={styles.searchInput}
                onSubmitEditing={handleSearchProducts}
              />

              <TouchableOpacity
                style={styles.searchButton}
                onPress={handleSearchProducts}
              >
                <Feather name="search" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            {searchLoading ? (
              <ActivityIndicator
                size="large"
                color="#38BDF8"
                style={styles.loading}
              />
            ) : null}

            <FlatList
              data={searchResults}
              keyExtractor={item => item.id}
              contentContainerStyle={styles.productsList}
              ListEmptyComponent={
                !searchLoading ? (
                  <Text style={styles.emptyText}>
                    Pesquisa um produto para veres as opções do Continente.
                  </Text>
                ) : null
              }
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.productCard}
                  onPress={() => handleAddContinenteProduct(item)}
                >
                  {item.image ? (
                    <Image
                      source={{ uri: item.image }}
                      style={styles.productImage}
                    />
                  ) : (
                    <View style={styles.productImageFallback}>
                      <Feather name="image" size={22} color="#64748B" />
                    </View>
                  )}

                  <View style={styles.productInfo}>
                    <Text style={styles.productName}>{item.name}</Text>

                    <Text style={styles.productSupermarket}>
                      {item.supermarket}
                    </Text>

                    <Text style={styles.productPrice}>{item.priceText}</Text>

                    {item.unitPrice ? (
                      <Text style={styles.productUnitPrice}>
                        {item.unitPrice}
                      </Text>
                    ) : null}
                  </View>

                  <Feather name="plus-circle" size={24} color="#38BDF8" />
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>

      <Modal visible={showFavorites} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Favoritos</Text>

              <TouchableOpacity onPress={() => setShowFavorites(false)}>
                <Feather name="x" size={24} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            {favorites.length === 0 ? (
              <Text style={styles.emptyText}>
                Ainda não tens favoritos. Carrega na estrela de um produto.
              </Text>
            ) : (
              favorites.map(favorite => (
                <TouchableOpacity
                  key={favorite.id}
                  style={styles.favoriteItem}
                  onPress={() => handleAddFavoriteToList(favorite)}
                >
                  <View>
                    <Text style={styles.favoriteName}>{favorite.name}</Text>
                    <Text style={styles.itemMeta}>
                      {favorite.category} • Qtd: {favorite.defaultQuantity} •{' '}
                      {formatMoney(favorite.defaultPrice)}
                    </Text>
                  </View>

                  <Feather name="plus-circle" size={22} color="#38BDF8" />
                </TouchableOpacity>
              ))
            )}
          </View>
        </View>
      </Modal>

      <Modal visible={showSavedListsModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCardLarge}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Listas guardadas</Text>

              <TouchableOpacity onPress={() => setShowSavedListsModal(false)}>
                <Feather name="x" size={24} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <FlatList
              data={savedLists}
              keyExtractor={item => item.id}
              contentContainerStyle={styles.historyList}
              ListEmptyComponent={
                <Text style={styles.emptyText}>
                  Ainda não tens listas guardadas.
                </Text>
              }
              renderItem={({ item }) => (
                <View style={styles.historyCard}>
                  <View style={styles.historyHeader}>
                    <View>
                      <Text style={styles.historyTitle}>{item.name}</Text>
                      <Text style={styles.historyMeta}>
                        Guardada em {formatFirebaseDate(item.savedAt)}
                      </Text>
                      <Text style={styles.historyMeta}>
                        {item.itemsCount} produtos
                      </Text>
                    </View>

                    <Text style={styles.historyTotal}>
                      {formatMoney(item.total || 0)}
                    </Text>
                  </View>

                  {item.items?.map((product, index) => (
                    <View
                      key={`${product.name}-${index}`}
                      style={styles.historyItem}
                    >
                      <Text style={styles.historyItemName}>{product.name}</Text>

                      <Text style={styles.historyItemMeta}>
                        Qtd: {product.quantity} •{' '}
                        {formatMoney(product.price || 0)} • Total:{' '}
                        {formatMoney(
                          Number(product.price || 0) *
                            Number(product.quantity || 1)
                        )}
                      </Text>
                    </View>
                  ))}

                  <TouchableOpacity
                    style={styles.reuseButton}
                    onPress={() => handleUseSavedList(item)}
                  >
                    <Feather name="copy" size={17} color="#FFFFFF" />
                    <Text style={styles.reuseButtonText}>
                      Usar esta lista
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.deleteSavedButton}
                    onPress={() => handleDeleteSavedList(item.id)}
                  >
                    <Feather name="trash-2" size={17} color="#EF4444" />
                    <Text style={styles.deleteSavedButtonText}>
                      Apagar lista guardada
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            />
          </View>
        </View>
      </Modal>

      <Modal visible={showHistoryModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCardLarge}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Histórico de compras</Text>

              <TouchableOpacity onPress={() => setShowHistoryModal(false)}>
                <Feather name="x" size={24} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <FlatList
              data={purchaseHistory}
              keyExtractor={item => item.id}
              contentContainerStyle={styles.historyList}
              ListEmptyComponent={
                <Text style={styles.emptyText}>
                  Ainda não tens compras finalizadas.
                </Text>
              }
              renderItem={({ item }) => (
                <View style={styles.historyCard}>
                  <View style={styles.historyHeader}>
                    <View>
                      <Text style={styles.historyTitle}>
                        Compra de {formatFirebaseDate(item.finishedAt)}
                      </Text>
                      <Text style={styles.historyMeta}>
                        {item.itemsCount} produtos • {item.boughtCount}{' '}
                        comprados
                      </Text>
                    </View>

                    <Text style={styles.historyTotal}>
                      {formatMoney(item.total || 0)}
                    </Text>
                  </View>

                  {item.items?.map((product, index) => (
                    <View
                      key={`${product.name}-${index}`}
                      style={styles.historyItem}
                    >
                      <Text style={styles.historyItemName}>{product.name}</Text>

                      <Text style={styles.historyItemMeta}>
                        Qtd: {product.quantity} •{' '}
                        {formatMoney(product.price || 0)} • Total:{' '}
                        {formatMoney(
                          Number(product.price || 0) *
                            Number(product.quantity || 1)
                        )}
                      </Text>
                    </View>
                  ))}
                </View>
              )}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#09111F',
    paddingTop: 56,
    paddingHorizontal: 18,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  kicker: {
    color: '#38BDF8',
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 5,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 34,
    fontWeight: '900',
  },
  logo: {
    width: 54,
    height: 54,
    borderRadius: 18,
    backgroundColor: '#101A33',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  heroCard: {
    marginTop: 24,
    padding: 20,
    borderRadius: 26,
    backgroundColor: '#101A33',
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  heroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  heroLabel: {
    color: '#94A3B8',
    fontSize: 14,
  },
  heroValue: {
    color: '#FFFFFF',
    fontSize: 36,
    fontWeight: '900',
    marginTop: 4,
  },
  remainingBox: {
    backgroundColor: '#09111F',
    borderRadius: 18,
    padding: 12,
    minWidth: 120,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  remainingLabel: {
    color: '#94A3B8',
    fontSize: 12,
  },
  remainingValue: {
    color: '#22C55E',
    fontSize: 18,
    fontWeight: '900',
    marginTop: 4,
  },
  progressInfo: {
    marginTop: 20,
    marginBottom: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  progressText: {
    color: '#CBD5E1',
    fontSize: 13,
    fontWeight: '700',
  },
  progressBar: {
    height: 10,
    backgroundColor: '#0F172A',
    borderRadius: 999,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#38BDF8',
    borderRadius: 999,
  },
  continenteButton: {
    marginTop: 18,
    backgroundColor: '#22C55E',
    paddingVertical: 15,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  continenteButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
    marginLeft: 8,
  },
  actionsRow: {
    flexDirection: 'row',
    marginTop: 12,
  },
  secondaryButton: {
    flex: 1,
    backgroundColor: '#101A33',
    borderWidth: 1,
    borderColor: '#1E293B',
    padding: 14,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    marginRight: 8,
  },
  secondaryButtonNoMargin: {
    flex: 1,
    backgroundColor: '#101A33',
    borderWidth: 1,
    borderColor: '#1E293B',
    padding: 14,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  secondaryButtonText: {
    color: '#FFFFFF',
    fontWeight: '800',
    marginLeft: 8,
  },
  dangerButtonNoMargin: {
    flex: 1,
    backgroundColor: '#101A33',
    borderWidth: 1,
    borderColor: '#3F1D2B',
    padding: 14,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  dangerButtonText: {
    color: '#EF4444',
    fontWeight: '800',
    marginLeft: 8,
  },
  sectionTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '900',
    marginTop: 22,
    marginBottom: 12,
  },
  categoriesScroll: {
    marginTop: 12,
  },
  filterChip: {
    backgroundColor: '#101A33',
    borderWidth: 1,
    borderColor: '#1E293B',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    marginRight: 8,
  },
  filterChipActive: {
    backgroundColor: '#22C55E',
    borderColor: '#22C55E',
  },
  filterText: {
    color: '#94A3B8',
    fontWeight: '800',
  },
  filterTextActive: {
    color: '#FFFFFF',
  },
  list: {
    paddingTop: 18,
  },
  card: {
    backgroundColor: '#101A33',
    padding: 16,
    borderRadius: 20,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  checkBox: {
    width: 30,
    height: 30,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#38BDF8',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  checkBoxActive: {
    backgroundColor: '#22C55E',
    borderColor: '#22C55E',
  },
  itemImage: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#0F172A',
    marginRight: 12,
  },
  itemContent: {
    flex: 1,
  },
  itemName: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
  },
  itemChecked: {
    color: '#64748B',
    textDecorationLine: 'line-through',
  },
  itemMeta: {
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 4,
  },
  itemTotal: {
    color: '#38BDF8',
    fontSize: 13,
    fontWeight: '900',
    marginTop: 5,
  },
  quantityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  quantityButton: {
    width: 28,
    height: 28,
    borderRadius: 9,
    backgroundColor: '#1E293B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  quantityText: {
    color: '#FFFFFF',
    fontWeight: '800',
    marginHorizontal: 10,
  },
  itemActions: {
    flexDirection: 'row',
    marginLeft: 8,
  },
  iconAction: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: '#09111F',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  emptyBox: {
    alignItems: 'center',
    marginTop: 60,
    padding: 24,
  },
  emptyTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '900',
    marginTop: 12,
  },
  emptyText: {
    color: '#94A3B8',
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.78)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#101A33',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 22,
    maxHeight: '75%',
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  modalCardLarge: {
    backgroundColor: '#101A33',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 22,
    height: '85%',
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '900',
  },
  searchRow: {
    flexDirection: 'row',
    marginTop: 18,
  },
  searchInput: {
    flex: 1,
    backgroundColor: '#09111F',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 14,
    color: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#1E293B',
    fontSize: 15,
    marginRight: 10,
  },
  searchButton: {
    width: 54,
    borderRadius: 16,
    backgroundColor: '#38BDF8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loading: {
    marginTop: 22,
  },
  productsList: {
    paddingTop: 18,
    paddingBottom: 40,
  },
  productCard: {
    backgroundColor: '#09111F',
    borderRadius: 18,
    padding: 12,
    borderWidth: 1,
    borderColor: '#1E293B',
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  productImage: {
    width: 64,
    height: 64,
    borderRadius: 14,
    backgroundColor: '#0F172A',
    marginRight: 12,
  },
  productImageFallback: {
    width: 64,
    height: 64,
    borderRadius: 14,
    backgroundColor: '#0F172A',
    marginRight: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  productInfo: {
    flex: 1,
  },
  productName: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  productSupermarket: {
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 4,
  },
  productPrice: {
    color: '#22C55E',
    fontSize: 16,
    fontWeight: '900',
    marginTop: 5,
  },
  productUnitPrice: {
    color: '#64748B',
    fontSize: 12,
    marginTop: 2,
  },
  favoriteItem: {
    marginTop: 14,
    backgroundColor: '#09111F',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1E293B',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  favoriteName: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
  },
  historyList: {
    paddingTop: 18,
    paddingBottom: 40,
  },
  historyCard: {
    backgroundColor: '#09111F',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1E293B',
    marginBottom: 14,
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  historyTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
  },
  historyMeta: {
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 4,
  },
  historyTotal: {
    color: '#22C55E',
    fontSize: 18,
    fontWeight: '900',
  },
  historyItem: {
    borderTopWidth: 1,
    borderTopColor: '#1E293B',
    paddingTop: 10,
    marginTop: 10,
  },
  historyItemName: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  historyItemMeta: {
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 4,
  },
  reuseButton: {
    marginTop: 14,
    backgroundColor: '#38BDF8',
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  reuseButtonText: {
    color: '#FFFFFF',
    fontWeight: '900',
    marginLeft: 8,
  },
  deleteSavedButton: {
    marginTop: 10,
    backgroundColor: '#190D14',
    borderWidth: 1,
    borderColor: '#3F1D2B',
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  deleteSavedButtonText: {
    color: '#EF4444',
    fontWeight: '900',
    marginLeft: 8,
  },
  bottomSpace: {
    height: 40,
  },
});