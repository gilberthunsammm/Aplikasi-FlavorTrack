import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";

import LocationTracker from "../../components/LocationTracker";
import MenuCard from "../../components/MenuCard";
import OrderSummary from "../../components/OrderSummary";

import {
  cancelAllNotifications,
  getScheduledNotifications,
  scheduleNotification,
  sendLocalNotification,
  sendTestRemotePush,
} from "../../services/notificationService";

import { getStyles } from "../../constants/styles";
import { FoodCategory, MenuItem } from "../../constants/types";
import { CartItem } from "../../constants/utils";
import { useAuth } from "../../context/AuthContext";
import { useNotifications } from "../../context/NotificationContext";
import { fetchMenuFromAPI } from "../../services/api";

export default function Index() {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const {
    pushToken,
    pushTokenError,
    isRegisteringPush,
    lastNotification,
    lastResponse,
    refreshPushToken,
  } = useNotifications();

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

  const [scheduledNotificationId, setScheduledNotificationId] = useState<
    string | null
  >(null);

  const [isNotificationLoading, setIsNotificationLoading] = useState(false);
  const [isSendingRemotePush, setIsSendingRemotePush] = useState(false);

  const styles = getStyles(isDarkMode);

  const displayName =
    user?.user_metadata?.full_name || user?.email || "Pelanggan";

  // ==========================================
  // MENGAMBIL DATA MENU DARI REST API
  // ==========================================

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
        Alert.alert("Gagal", "Tidak dapat mengambil data menu.");
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, []);

  // ==========================================
  // KIRIM LOCAL NOTIFICATION
  // ==========================================

  const handleSendLocalNotification = async () => {
    try {
      setIsNotificationLoading(true);

      const notificationId = await sendLocalNotification();

      if (notificationId) {
        Alert.alert(
          "Berhasil! 🔔",
          "Local Notification FlavorTrack berhasil dikirim.",
        );
      } else {
        Alert.alert(
          "Notifikasi Gagal",
          "Pastikan izin notifikasi sudah diberikan.",
        );
      }
    } catch (error) {
      console.error("Local notification error:", error);

      Alert.alert("Terjadi Kesalahan", "Tidak dapat mengirim notifikasi.");
    } finally {
      setIsNotificationLoading(false);
    }
  };

  // ==========================================
  // TEST ROUTING NOTIFIKASI (TAP -> HALAMAN)
  // ==========================================

  const handleSendRouteNotification = async (screen: "detail" | "orders") => {
    try {
      setIsNotificationLoading(true);

      const isDetail = screen === "detail";
      const notificationId = await sendLocalNotification({
        title: isDetail
          ? "FlavorTrack Promo! 🎉"
          : "Pengingat Pesanan FlavorTrack 🧾",
        body: isDetail
          ? "Ketuk untuk membuka halaman Detail & Promo."
          : "Ketuk untuk membuka halaman Riwayat Pesanan.",
        screen,
        type: isDetail ? "promo" : "order",
        info: isDetail
          ? "Diskon 25% spesial dari ketukan notifikasi FlavorTrack!"
          : undefined,
      });

      if (notificationId) {
        Alert.alert(
          "Notifikasi Routing Terkirim! 🧭",
          `Ketuk notifikasi yang muncul untuk membuka halaman ${isDetail ? "Detail & Promo" : "Riwayat Pesanan"}.`,
        );
      } else {
        Alert.alert(
          "Notifikasi Gagal",
          "Pastikan izin notifikasi sudah diberikan.",
        );
      }
    } catch (error) {
      console.error("Route notification error:", error);
      Alert.alert("Terjadi Kesalahan", "Tidak dapat mengirim notifikasi test.");
    } finally {
      setIsNotificationLoading(false);
    }
  };

  // ==========================================
  // TEST REMOTE PUSH NOTIFICATION (EXPO API)
  // ==========================================

  const handleSendTestRemotePush = async () => {
    if (!pushToken) {
      Alert.alert(
        "Push Token Belum Tersedia",
        pushTokenError ||
        "Tekan 'Daftarkan / Refresh Push Token' terlebih dahulu.",
      );
      return;
    }

    try {
      setIsSendingRemotePush(true);

      const result = await sendTestRemotePush(pushToken, {
        title: "Test Remote Push FlavorTrack 🚀",
        body: "Ketuk notifikasi jarak jauh ini untuk membuka Detail & Promo.",
        screen: "detail",
        type: "promo",
        info: "Promo spesial dari Remote Push Notification!",
      });

      if (result.success) {
        Alert.alert(
          "Remote Push Terkirim! 🚀",
          "Notifikasi dikirim lewat Expo Push API. Cek banner notifikasi di perangkatmu.",
        );
      } else {
        Alert.alert(
          "Gagal Mengirim Remote Push",
          result.error || "Periksa token dan koneksi internet.",
        );
      }
    } finally {
      setIsSendingRemotePush(false);
    }
  };

  // ==========================================
  // JADWALKAN NOTIFIKASI 10 DETIK
  // ==========================================

  const handleScheduleNotification = async () => {
    try {
      setIsNotificationLoading(true);

      const notificationId = await scheduleNotification();

      if (notificationId) {
        setScheduledNotificationId(notificationId);

        Alert.alert(
          "Pengingat Dijadwalkan! ⏰",
          "FlavorTrack akan mengirim notifikasi dalam 10 detik.",
        );
      } else {
        Alert.alert(
          "Gagal Menjadwalkan",
          "Pastikan izin notifikasi sudah diberikan.",
        );
      }
    } catch (error) {
      console.error("Schedule notification error:", error);

      Alert.alert("Terjadi Kesalahan", "Tidak dapat menjadwalkan notifikasi.");
    } finally {
      setIsNotificationLoading(false);
    }
  };

  // ==========================================
  // MELIHAT DAFTAR NOTIFIKASI
  // ==========================================

  const handleGetScheduledNotifications = async () => {
    try {
      const notifications = await getScheduledNotifications();

      if (notifications.length === 0) {
        Alert.alert(
          "Daftar Notifikasi",
          "Tidak ada notifikasi yang sedang dijadwalkan.",
        );
        return;
      }

      Alert.alert(
        "Daftar Notifikasi",
        `Jumlah notifikasi terjadwal: ${notifications.length}\n\n${notifications
          .map(
            (item, index) =>
              `${index + 1}. ${item.content.title || "Tanpa Judul"}`,
          )
          .join("\n")}`,
      );
    } catch (error) {
      console.error("Get notification error:", error);

      Alert.alert(
        "Terjadi Kesalahan",
        "Tidak dapat mengambil daftar notifikasi.",
      );
    }
  };

  // ==========================================
  // MEMBATALKAN SEMUA NOTIFIKASI
  // ==========================================

  const handleCancelNotifications = () => {
    Alert.alert(
      "Batalkan Notifikasi",
      "Apakah kamu yakin ingin membatalkan semua notifikasi terjadwal?",
      [
        {
          text: "Tidak",
          style: "cancel",
        },
        {
          text: "Ya, Batalkan",
          style: "destructive",
          onPress: async () => {
            try {
              setIsNotificationLoading(true);

              const success = await cancelAllNotifications();

              if (success) {
                setScheduledNotificationId(null);

                Alert.alert(
                  "Berhasil",
                  "Semua notifikasi terjadwal berhasil dibatalkan.",
                );
              } else {
                Alert.alert("Gagal", "Tidak dapat membatalkan notifikasi.");
              }
            } catch (error) {
              console.error("Cancel notification error:", error);

              Alert.alert("Terjadi Kesalahan", "Gagal membatalkan notifikasi.");
            } finally {
              setIsNotificationLoading(false);
            }
          },
        },
      ],
    );
  };

  // ==========================================
  // FILTER MENU
  // ==========================================

  const filteredMenu = menuData.filter((item) => {
    const matchesSearch = item.name
      .toLowerCase()
      .includes(searchQuery.toLowerCase());

    const matchesCategory = activeCategory
      ? item.category === activeCategory
      : true;

    return matchesSearch && matchesCategory;
  });

  // ==========================================
  // MENAMBAH ITEM KE KERANJANG
  // ==========================================

  const handleAddToCart = (item: MenuItem) => {
    setCart((prevCart) => {
      const existingItem = prevCart.find((cartItem) => cartItem.id === item.id);

      if (existingItem) {
        return prevCart.map((cartItem) =>
          cartItem.id === item.id
            ? {
              ...cartItem,
              qty: cartItem.qty + 1,
            }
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

  // ==========================================
  // MENGURANGI ITEM KERANJANG
  // ==========================================

  const handleDecreaseItem = (id: string) => {
    setCart((prevCart) => {
      const existingItem = prevCart.find((cartItem) => cartItem.id === id);

      if (existingItem && existingItem.qty > 1) {
        return prevCart.map((cartItem) =>
          cartItem.id === id
            ? {
              ...cartItem,
              qty: cartItem.qty - 1,
            }
            : cartItem,
        );
      }

      return prevCart.filter((cartItem) => cartItem.id !== id);
    });
  };

  // ==========================================
  // TAMPILAN UTAMA FLAVORTRACK
  // ==========================================

  return (
    <View style={[styles.mainContainer, { flex: 1, position: "relative" }]}>
      {/* ================================== */}
      {/* HALAMAN UTAMA YANG BISA DI-SCROLL */}
      {/* ================================== */}

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingBottom: cart.length > 0 ? 110 : 30,
        }}
        showsVerticalScrollIndicator={true}
        keyboardShouldPersistTaps="handled"
      >
        {/* ================================== */}
        {/* HEADER FLAVORTRACK */}
        {/* ================================== */}

        <View style={styles.header}>
          <View style={styles.headerRow}>
            <View
              style={{
                flex: 1,
                flexDirection: "row",
                alignItems: "center",
                gap: 10,
              }}
            >
              <Image
                source={require("../../../assets/images/flavortrack-logo.png")}
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 10,
                }}
                contentFit="cover"
              />
              <View style={{ flex: 1 }}>
                <Text style={styles.headerTitle}>{appTitle}</Text>

                <Text style={styles.headerSubtitle} numberOfLines={1}>
                  Halo, {displayName}
                </Text>
              </View>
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
                onValueChange={setIsDarkMode}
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
                onPress={() => signOut()}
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

          {/* NAVIGASI */}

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
        {/* MODUL 5 - LOCATION TRACKER */}
        {/* ========================================== */}

        <LocationTracker />

        {/* ========================================== */}
        {/* MODUL 6 - LOCAL NOTIFICATION */}
        {/* ========================================== */}

        <View
          style={{
            marginHorizontal: 12,
            marginVertical: 10,
            padding: 14,
            backgroundColor: isDarkMode ? "#1e293b" : "#eff6ff",
            borderRadius: 14,
            borderWidth: 1,
            borderColor: isDarkMode ? "#334155" : "#bfdbfe",
          }}
        >
          <Text
            style={{
              fontSize: 16,
              fontWeight: "bold",
              color: isDarkMode ? "#f8fafc" : "#1e3a8a",
              marginBottom: 5,
            }}
          >
            🔔 Local Notification
          </Text>

          <Text
            style={{
              fontSize: 12,
              color: isDarkMode ? "#cbd5e1" : "#475569",
              marginBottom: 12,
            }}
          >
            Kelola notifikasi dan pengingat menu FlavorTrack.
          </Text>

          {/* KIRIM NOTIFIKASI */}

          <Pressable
            disabled={isNotificationLoading}
            onPress={handleSendLocalNotification}
            style={{
              backgroundColor: "#2563eb",
              padding: 12,
              borderRadius: 10,
              alignItems: "center",
              marginBottom: 8,
              opacity: isNotificationLoading ? 0.6 : 1,
            }}
          >
            <Text
              style={{
                color: "#fff",
                fontWeight: "bold",
                fontSize: 13,
              }}
            >
              🔔 Kirim Notifikasi Sekarang
            </Text>
          </Pressable>

          {/* JADWALKAN NOTIFIKASI */}

          <Pressable
            disabled={isNotificationLoading}
            onPress={handleScheduleNotification}
            style={{
              backgroundColor: "#059669",
              padding: 12,
              borderRadius: 10,
              alignItems: "center",
              marginBottom: 8,
              opacity: isNotificationLoading ? 0.6 : 1,
            }}
          >
            <Text
              style={{
                color: "#fff",
                fontWeight: "bold",
                fontSize: 13,
              }}
            >
              ⏰ Jadwalkan Notifikasi (10 Detik)
            </Text>
          </Pressable>

          {/* LIHAT NOTIFIKASI */}

          <Pressable
            disabled={isNotificationLoading}
            onPress={handleGetScheduledNotifications}
            style={{
              backgroundColor: "#7c3aed",
              padding: 12,
              borderRadius: 10,
              alignItems: "center",
              marginBottom: 8,
            }}
          >
            <Text
              style={{
                color: "#fff",
                fontWeight: "bold",
                fontSize: 13,
              }}
            >
              📋 Lihat Notifikasi Terjadwal
            </Text>
          </Pressable>

          {/* BATALKAN NOTIFIKASI */}

          <Pressable
            disabled={isNotificationLoading}
            onPress={handleCancelNotifications}
            style={{
              backgroundColor: "#dc2626",
              padding: 12,
              borderRadius: 10,
              alignItems: "center",
              opacity: isNotificationLoading ? 0.6 : 1,
            }}
          >
            <Text
              style={{
                color: "#fff",
                fontWeight: "bold",
                fontSize: 13,
              }}
            >
              ✖ Batalkan Semua Notifikasi
            </Text>
          </Pressable>

          {isNotificationLoading && (
            <ActivityIndicator
              size="small"
              color="#2563eb"
              style={{ marginTop: 10 }}
            />
          )}

          {scheduledNotificationId && (
            <Text
              style={{
                fontSize: 10,
                color: isDarkMode ? "#94a3b8" : "#64748b",
                marginTop: 10,
                textAlign: "center",
              }}
            >
              ID pengingat: {scheduledNotificationId}
            </Text>
          )}

          {/* TEST ROUTING DARI NOTIFIKASI */}

          <View style={{ flexDirection: "row", gap: 8, marginTop: 10 }}>
            <Pressable
              disabled={isNotificationLoading}
              onPress={() => handleSendRouteNotification("detail")}
              style={{
                flex: 1,
                backgroundColor: "#0284c7",
                padding: 10,
                borderRadius: 10,
                alignItems: "center",
                opacity: isNotificationLoading ? 0.6 : 1,
              }}
            >
              <Text
                style={{
                  color: "#fff",
                  fontWeight: "bold",
                  fontSize: 12,
                }}
              >
                🧭 Tap → Detail
              </Text>
            </Pressable>

            <Pressable
              disabled={isNotificationLoading}
              onPress={() => handleSendRouteNotification("orders")}
              style={{
                flex: 1,
                backgroundColor: "#0d9488",
                padding: 10,
                borderRadius: 10,
                alignItems: "center",
                opacity: isNotificationLoading ? 0.6 : 1,
              }}
            >
              <Text
                style={{
                  color: "#fff",
                  fontWeight: "bold",
                  fontSize: 12,
                }}
              >
                🧾 Tap → Pesanan
              </Text>
            </Pressable>
          </View>
        </View>

        {/* ========================================== */}
        {/* MODUL 6 - PUSH TOKEN, REMOTE PUSH & RECEIVER */}
        {/* ========================================== */}

        <View
          style={{
            marginHorizontal: 12,
            marginBottom: 10,
            padding: 14,
            backgroundColor: isDarkMode ? "#1e293b" : "#f0fdf4",
            borderRadius: 14,
            borderWidth: 1,
            borderColor: isDarkMode ? "#334155" : "#bbf7d0",
          }}
        >
          <Text
            style={{
              fontSize: 16,
              fontWeight: "bold",
              color: isDarkMode ? "#f8fafc" : "#14532d",
              marginBottom: 5,
            }}
          >
            📲 Push Token & Penerima Notifikasi
          </Text>

          <Text
            style={{
              fontSize: 12,
              color: isDarkMode ? "#cbd5e1" : "#475569",
              marginBottom: 10,
            }}
          >
            Registrasi Expo Push Token, uji remote push, dan pantau notifikasi
            masuk / routing.
          </Text>

          {/* STATUS TOKEN */}

          <View
            style={{
              padding: 10,
              borderRadius: 10,
              backgroundColor: isDarkMode ? "#0f172a" : "#ffffff",
              borderWidth: 1,
              borderColor: isDarkMode ? "#334155" : "#d1fae5",
              marginBottom: 10,
            }}
          >
            <Text
              style={{
                fontSize: 11,
                fontWeight: "bold",
                color: isDarkMode ? "#94a3b8" : "#64748b",
                marginBottom: 4,
              }}
            >
              Expo Push Token:
            </Text>

            {isRegisteringPush ? (
              <ActivityIndicator size="small" color="#059669" />
            ) : pushToken ? (
              <Text
                selectable
                style={{
                  fontSize: 11,
                  color: "#059669",
                  fontWeight: "600",
                }}
              >
                {pushToken}
              </Text>
            ) : (
              <Text
                style={{
                  fontSize: 11,
                  color: "#dc2626",
                }}
              >
                {pushTokenError || "Token belum terdaftar."}
              </Text>
            )}
          </View>

          <Pressable
            disabled={isRegisteringPush}
            onPress={refreshPushToken}
            style={{
              backgroundColor: "#059669",
              padding: 12,
              borderRadius: 10,
              alignItems: "center",
              marginBottom: 8,
              opacity: isRegisteringPush ? 0.6 : 1,
            }}
          >
            <Text
              style={{
                color: "#fff",
                fontWeight: "bold",
                fontSize: 13,
              }}
            >
              🔄 Daftarkan / Refresh Push Token
            </Text>
          </Pressable>

          <Pressable
            disabled={isSendingRemotePush || !pushToken}
            onPress={handleSendTestRemotePush}
            style={{
              backgroundColor: pushToken ? "#ea580c" : "#94a3b8",
              padding: 12,
              borderRadius: 10,
              alignItems: "center",
              opacity: isSendingRemotePush ? 0.6 : 1,
            }}
          >
            {isSendingRemotePush ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <Text
                style={{
                  color: "#fff",
                  fontWeight: "bold",
                  fontSize: 13,
                }}
              >
                🚀 Kirim Test Push Jarak Jauh
              </Text>
            )}
          </Pressable>

          {/* LOG PENERIMA NOTIFIKASI & ROUTING */}

          <View
            style={{
              marginTop: 10,
              padding: 10,
              borderRadius: 10,
              backgroundColor: isDarkMode ? "#0f172a" : "#ffffff",
              borderWidth: 1,
              borderColor: isDarkMode ? "#334155" : "#d1fae5",
            }}
          >
            <Text
              style={{
                fontSize: 11,
                fontWeight: "bold",
                color: isDarkMode ? "#cbd5e1" : "#334155",
                marginBottom: 3,
              }}
            >
              Notifikasi Masuk Terakhir (Foreground):
            </Text>
            <Text
              style={{
                fontSize: 11,
                color: isDarkMode ? "#94a3b8" : "#64748b",
                marginBottom: 8,
              }}
            >
              {lastNotification
                ? `[${lastNotification.timestamp}] ${lastNotification.title} — ${lastNotification.body}`
                : "Belum ada notifikasi masuk."}
            </Text>

            <Text
              style={{
                fontSize: 11,
                fontWeight: "bold",
                color: isDarkMode ? "#cbd5e1" : "#334155",
                marginBottom: 3,
              }}
            >
              Tap & Routing Terakhir:
            </Text>
            <Text
              style={{
                fontSize: 11,
                color: isDarkMode ? "#94a3b8" : "#64748b",
              }}
            >
              {lastResponse
                ? `[${lastResponse.timestamp}] ${lastResponse.title} → ${lastResponse.route || "/(app)"}`
                : "Belum ada notifikasi yang diketuk."}
            </Text>
          </View>
        </View>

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
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            nestedScrollEnabled
          >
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
        {/* DAFTAR MENU MAKANAN */}
        {/* ================================== */}

        <View style={{ flex: 1 }}>
          {isLoading ? (
            <ActivityIndicator
              size="large"
              color="#2563eb"
              style={{ marginTop: 50, marginBottom: 50 }}
            />
          ) : filteredMenu.length === 0 ? (
            <Text
              style={{
                textAlign: "center",
                marginTop: 30,
                marginBottom: 30,
                color: isDarkMode ? "#cbd5e1" : "#64748b",
              }}
            >
              Menu tidak ditemukan.
            </Text>
          ) : (
            filteredMenu.map((item) => (
              <MenuCard
                key={item.id}
                item={item}
                onAdd={handleAddToCart}
                isDarkMode={isDarkMode}
              />
            ))
          )}
        </View>
      </ScrollView>

      {/* ========================================== */}
      {/* MODUL 5 - CHECKOUT & HAPTIC (MELAYANG) */}
      {/* ========================================== */}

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
