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
import MenuCard from "../components/MenuCard";
import OrderSummary from "../components/OrderSummary";
import { getStyles } from "../constants/styles";
import { FoodCategory, MenuItem } from "../constants/types";
import { CartItem } from "../constants/utils";
import { fetchMenuFromAPI } from "../services/api";

export default function Index() {
  const router = useRouter();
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

  const filteredMenu = menuData.filter((item) => {
    const matchesSearch = item.name
      .toLowerCase()
      .includes(searchQuery.toLowerCase());
    const matchesCategory = activeCategory
      ? item.category === activeCategory
      : true;
    return matchesSearch && matchesCategory;
  });

  const handleAddToCart = (item: any) => {
    setCart((prevCart) => {
      const existingItem = prevCart.find((cartItem) => cartItem.id === item.id);
      if (existingItem) {
        return prevCart.map((cartItem) =>
          cartItem.id === item.id
            ? { ...cartItem, qty: cartItem.qty + 1 }
            : cartItem,
        );
      } else {
        return [
          ...prevCart,
          { id: item.id, name: item.name, price: item.price, qty: 1 },
        ];
      }
    });
  };

  const handleDecreaseItem = (id: string) => {
    setCart((prevCart) => {
      const existingItem = prevCart.find((cartItem) => cartItem.id === id);
      if (existingItem && existingItem.qty > 1) {
        return prevCart.map((cartItem) =>
          cartItem.id === id
            ? { ...cartItem, qty: cartItem.qty - 1 }
            : cartItem,
        );
      } else {
        return prevCart.filter((cartItem) => cartItem.id !== id);
      }
    });
  };

  return (
    <View style={styles.mainContainer}>
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <Text style={styles.headerTitle}>Welcome to {appTitle}</Text>
          <Switch
            value={isDarkMode}
            onValueChange={(value) => setIsDarkMode(value)}
            thumbColor={isDarkMode ? "#3b82f6" : "#f4f3f4"}
            trackColor={{ false: "#cbd5e1", true: "#1e293b" }}
          />
        </View>
        <Text style={styles.headerSubtitle}>
          Pesan menu favoritmu sekarang!
        </Text>

        <Pressable
          style={{
            marginTop: 12,
            backgroundColor: isDarkMode ? "#334155" : "#0f172a",
            padding: 10,
            borderRadius: 10,
            alignItems: "center",
          }}
          onPress={() =>
            router.push({
              pathname: "/detail",
              params: {
                info: "Promo Diskon Spesial UMM!",
                isDark: isDarkMode ? "true" : "false",
              },
            })
          }
        >
          <Text style={{ color: "#fff", fontWeight: "bold", fontSize: 13 }}>
            Lihat Info / Promo
          </Text>
        </Pressable>
      </View>

      <View style={styles.searchContainer}>
        <TextInput
          placeholder="Cari makanan atau minuman..."
          placeholderTextColor={isDarkMode ? "#94a3b8" : "#64748b"}
          style={styles.searchInput}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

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
              style={{ textAlign: "center", marginTop: 20, color: "#64748b" }}
            >
              Menu tidak ditemukan.
            </Text>
          }
        />
      )}

      <OrderSummary
        cartData={cart}
        onDecrease={handleDecreaseItem}
        onClearCart={() => setCart([])}
        isDarkMode={isDarkMode}
      />
    </View>
  );
}
