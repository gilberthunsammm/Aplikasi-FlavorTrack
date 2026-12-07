import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";

import MenuCard from "../../components/MenuCard";
import OrderSummary from "../../components/OrderSummary";

// ==========================================
// FITUR MODUL 5 - BAGIAN GILBERT
// Expo Location / GPS Tracker
// ==========================================
import LocationTracker from "../../components/LocationTracker";

import { getStyles } from "../../constants/styles";
import { FoodCategory, MenuItem } from "../../constants/types";
import { CartItem } from "../../constants/utils";
import { useAuth } from "../../context/AuthContext";
import { fetchMenuFromAPI } from "../../services/api";

export default function Index() {
  const router = useRouter();

  // Mengambil data user dan fungsi signOut
  const { user, signOut } = useAuth();

  const appTitle = "FlavorTrack";

  const categories: FoodCategory[] = ["food", "drink", "snack", "dessert"];

  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<FoodCategory | null>(
    null,
  );

  const [cart, setCart] = useState<CartItem[]>([]);
  const [menuData, setMenuData] = useState<MenuItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDarkMode, setIsDarkMode] = useState(false);

  const styles = getStyles(isDarkMode);

  // Menampilkan nama pengguna
  const displayName =
    user?.user_metadata?.full_name || user?.email || "Pelanggan";

  // Mengambil daftar menu dari REST API
  useEffect(() => {
    const loadData = async () => {
      try {
        setIsLoading(true);

        const response = await fetchMenuFromAPI();

        if (response.success) {
          setMenuData(response.data);
        }
      } catch (error) {
        console.error("Error fetching data:", error);
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, []);

  // Filter menu berdasarkan pencarian dan kategori
  const filteredMenu = menuData.filter((item) => {
    const matchesSearch = item.name
      .toLowerCase()
      .includes(searchQuery.toLowerCase());

    const matchesCategory = activeCategory
      ? item.category === activeCategory
      : true;

    return matchesSearch && matchesCategory;
  });

  // Menambah item ke keranjang
  const handleAddToCart = (item: MenuItem) => {
    setCart((prevCart) => {
      const existingItem = prevCart.find((cartItem) => cartItem.id === item.id);

      if (existingItem) {
        return prevCart.map((cartItem) =>
          cartItem.id === item.id
            ? { ...cartItem, qty: cartItem.qty + 1 }
            : cartItem,
        );
      }

      return [
        ...prevCart,
        {
          id: item.id,
          name: item.name,
          price: item.price,
          qty: 1,
        },
      ];
    });
  };

  // Mengurangi jumlah atau menghapus item dari keranjang
  const handleDecreaseItem = (id: string) => {
    setCart((prevCart) => {
      const existingItem = prevCart.find((cartItem) => cartItem.id === id);

      if (existingItem && existingItem.qty > 1) {
        return prevCart.map((cartItem) =>
          cartItem.id === id
            ? { ...cartItem, qty: cartItem.qty - 1 }
            : cartItem,
        );
      }

      return prevCart.filter((cartItem) => cartItem.id !== id);
    });
  };

  return (
    <View style={styles.mainContainer}>
      {/* ================================== */}
      {/* HEADER FLAVORTRACK */}
      {/* ================================== */}

      <View style={styles.header}>
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle}>{appTitle}</Text>

            <Text style={styles.headerSubtitle} numberOfLines={1}>
              Halo, {displayName}
            </Text>
          </View>

          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 8,
            }}
          >
            <Switch
              value={isDarkMode}
              onValueChange={(value) => setIsDarkMode(value)}
              thumbColor={isDarkMode ? "#3b82f6" : "#f4f3f4"}
              trackColor={{
                false: "#cbd5e1",
                true: "#1e293b",
              }}
            />

            <Pressable
              style={{
                backgroundColor: "#ef4444",
                paddingHorizontal: 10,
                paddingVertical: 6,
                borderRadius: 8,
              }}
              onPress={signOut}
            >
              <Text
                style={{
                  color: "#fff",
                  fontWeight: "bold",
                  fontSize: 12,
                }}
              >
                Keluar
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Tombol navigasi */}
        <View
          style={{
            flexDirection: "row",
            gap: 10,
            marginTop: 12,
          }}
        >
          <Pressable
            style={{
              flex: 1,
              backgroundColor: isDarkMode ? "#334155" : "#0f172a",
              padding: 10,
              borderRadius: 10,
              alignItems: "center",
            }}
            onPress={() =>
              router.push({
                pathname: "/(app)/detail" as any,
                params: {
                  info: "Promo Diskon Spesial UMM!",
                  isDark: isDarkMode ? "true" : "false",
                },
              })
            }
          >
            <Text
              style={{
                color: "#fff",
                fontWeight: "bold",
                fontSize: 12,
              }}
            >
              Info / Promo
            </Text>
          </Pressable>

          <Pressable
            style={{
              flex: 1,
              backgroundColor: "#2563eb",
              padding: 10,
              borderRadius: 10,
              alignItems: "center",
            }}
            onPress={() =>
              router.push({
                pathname: "/(app)/orders" as any,
                params: {
                  isDark: isDarkMode ? "true" : "false",
                },
              })
            }
          >
            <Text
              style={{
                color: "#fff",
                fontWeight: "bold",
                fontSize: 12,
              }}
            >
              Riwayat Pesanan
            </Text>
          </Pressable>
        </View>
      </View>

      {/* ========================================== */}
      {/* MODUL 5 - LOCATION TRACKER MILIK GILBERT */}
      {/* ========================================== */}

      <LocationTracker />

      {/* ================================== */}
      {/* PENCARIAN MENU */}
      {/* ================================== */}

      <View style={styles.searchContainer}>
        <TextInput
          placeholder="Cari makanan atau minuman..."
          placeholderTextColor={isDarkMode ? "#94a3b8" : "#64748b"}
          style={styles.searchInput}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {/* ================================== */}
      {/* FILTER KATEGORI */}
      {/* ================================== */}

      <View style={styles.categoryContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <Pressable
            style={[
              styles.categoryChip,
              activeCategory === null
                ? { backgroundColor: "#2563eb" }
                : styles.categoryChipInactive,
            ]}
            onPress={() => setActiveCategory(null)}
          >
            <Text
              style={[
                styles.categoryText,
                {
                  color:
                    activeCategory === null
                      ? "#ffffff"
                      : isDarkMode
                        ? "#f8fafc"
                        : "#0f172a",
                },
              ]}
            >
              ALL
            </Text>
          </Pressable>

          {categories.map((cat, index) => (
            <Pressable
              key={`cat-${index}`}
              style={[
                styles.categoryChip,
                activeCategory === cat
                  ? { backgroundColor: "#2563eb" }
                  : styles.categoryChipInactive,
              ]}
              onPress={() => setActiveCategory(cat)}
            >
              <Text
                style={[
                  styles.categoryText,
                  {
                    color:
                      activeCategory === cat
                        ? "#ffffff"
                        : isDarkMode
                          ? "#f8fafc"
                          : "#0f172a",
                  },
                ]}
              >
                {cat.toUpperCase()}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {/* ================================== */}
      {/* DAFTAR MENU */}
      {/* ================================== */}

      {isLoading ? (
        <ActivityIndicator
          size="large"
          color="#2563eb"
          style={{ marginTop: 50 }}
        />
      ) : (
        <FlatList
          data={filteredMenu}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <MenuCard
              item={item}
              onAdd={handleAddToCart}
              isDarkMode={isDarkMode}
            />
          )}
          contentContainerStyle={styles.listContainer}
          ListEmptyComponent={
            <Text
              style={{
                textAlign: "center",
                marginTop: 20,
                color: "#64748b",
              }}
            >
              Menu tidak ditemukan.
            </Text>
          }
        />
      )}

      {/* ================================== */}
      {/* RINGKASAN KERANJANG DAN CHECKOUT */}
      {/* ================================== */}

{/* ================================================== */}
      {/* MODUL 5 - INTEGRASI CHECKOUT & HAPTIC (TEGAR)      */}
      {/* Menghubungkan Cart, User Session, & OrderSummary   */}
      {/* ================================================== */}

      <OrderSummary
        cartData={cart}
        onDecrease={handleDecreaseItem}
        onClearCart={() => setCart([])}
        isDarkMode={isDarkMode}
        userId={user?.id}
      />
    </View>
  );
}
