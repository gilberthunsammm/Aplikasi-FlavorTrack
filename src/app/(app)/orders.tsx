import { Stack, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    FlatList,
    Pressable,
    RefreshControl,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";
import { OrderRecord } from "../../constants/types";
import { formatRupiah } from "../../constants/utils";
import { useAuth } from "../../context/AuthContext";
import { supabase } from "../../lib/supabase";

export default function OrdersScreen() {
  const { user } = useAuth();
  const { isDark } = useLocalSearchParams();
  const isDarkMode = isDark === "true";

  // State untuk daftar riwayat pesanan dari PostgreSQL Supabase
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // State untuk form tambah pesanan cepat (CREATE)
  const [quickItem, setQuickItem] = useState("");
  const [quickPrice, setQuickPrice] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const bg = isDarkMode ? "#0f172a" : "#f8fafc";
  const cardBg = isDarkMode ? "#1e293b" : "#ffffff";
  const textMain = isDarkMode ? "#f8fafc" : "#0f172a";
  const textSub = isDarkMode ? "#94a3b8" : "#64748b";
  const border = isDarkMode ? "#334155" : "#cbd5e1";

  // READ (SELECT): Mengambil semua pesanan milik user yang sedang login (otomatis terfilter oleh kebijakan RLS)
  const fetchOrders = useCallback(async () => {
    const { data, error } = await supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      Alert.alert("Gagal memuat pesanan", error.message);
    } else if (data) {
      setOrders(data as OrderRecord[]);
    }
    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  // Handler untuk fitur Pull-to-Refresh saat layar ditarik ke bawah
  const onRefresh = () => {
    setRefreshing(true);
    fetchOrders();
  };

  // CREATE (INSERT): Menambahkan catatan pesanan baru langsung ke tabel 'orders'
  const handleQuickCreate = async () => {
    if (!quickItem.trim() || !user) return;
    const parsedPrice = parseInt(quickPrice, 10) || 20000;

    setSubmitting(true);
    const { data, error } = await supabase
      .from("orders")
      .insert([
        {
          user_id: user.id,
          items_summary: quickItem.trim(),
          total_price: parsedPrice,
          status: "pending",
        },
      ])
      .select();

    if (error) {
      Alert.alert("Gagal menambah pesanan", error.message);
    } else if (data && data.length > 0) {
      // Langsung tambahkan baris baru ke tampilan tanpa perlu reload ulang
      setOrders((prev) => [data[0] as OrderRecord, ...prev]);
      setQuickItem("");
      setQuickPrice("");
    }
    setSubmitting(false);
  };

  // UPDATE dengan pola Optimistic UI & Rollback otomatis jika server menolak
  const handleToggleStatus = async (order: OrderRecord) => {
    const nextStatus = order.status === "pending" ? "completed" : "pending";
    const previousOrders = [...orders];

    // Perbarui UI secara instan terlebih dahulu
    setOrders((prev) =>
      prev.map((item) => (item.id === order.id ? { ...item, status: nextStatus } : item))
    );

    const { error } = await supabase
      .from("orders")
      .update({ status: nextStatus })
      .eq("id", order.id);

    if (error) {
      // Kembalikan state semula (rollback) jika gagal
      setOrders(previousOrders);
      Alert.alert("Gagal memperbarui status", error.message);
    }
  };

  // DELETE dengan pola Optimistic UI & Rollback otomatis jika gagal
  const handleDeleteOrder = async (orderId: string) => {
    const previousOrders = [...orders];

    // Hapus item dari layar secara instan
    setOrders((prev) => prev.filter((item) => item.id !== orderId));

    const { error } = await supabase.from("orders").delete().eq("id", orderId);

    if (error) {
      // Kembalikan data jika penghapusan di Supabase gagal
      setOrders(previousOrders);
      Alert.alert("Gagal menghapus pesanan", error.message);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: bg }]}>
      <Stack.Screen
        options={{
          headerStyle: { backgroundColor: bg },
          headerTintColor: textMain,
        }}
      />

      {/* Form Input Pesanan Cepat (CREATE) */}
      <View style={[styles.formCard, { backgroundColor: cardBg, borderColor: border }]}>
        <Text style={[styles.sectionTitle, { color: textMain }]}>Catat Pesanan Cepat</Text>
        <TextInput
          style={[styles.input, { color: textMain, borderColor: border, backgroundColor: bg }]}
          placeholder="Contoh: 1x Sushi, 1x Es Teh"
          placeholderTextColor={textSub}
          value={quickItem}
          onChangeText={setQuickItem}
        />
        <View style={{ flexDirection: "row", gap: 8 }}>
          <TextInput
            style={[styles.input, { flex: 1, color: textMain, borderColor: border, backgroundColor: bg, marginBottom: 0 }]}
            placeholder="Harga (mis. 25000)"
            placeholderTextColor={textSub}
            keyboardType="numeric"
            value={quickPrice}
            onChangeText={setQuickPrice}
          />
          <Pressable
            style={[styles.addBtn, submitting && { opacity: 0.7 }]}
            disabled={submitting}
            onPress={handleQuickCreate}
          >
            {submitting ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={styles.addBtnText}>Simpan</Text>
            )}
          </Pressable>
        </View>
      </View>

      {/* Daftar Riwayat Pesanan (READ, UPDATE, DELETE) */}
      {loading ? (
        <ActivityIndicator size="large" color="#2563eb" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(item) => item.id}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          contentContainerStyle={{ paddingBottom: 30 }}
          ListEmptyComponent={
            <Text style={{ textAlign: "center", color: textSub, marginTop: 40 }}>
              Belum ada riwayat pesanan untuk akun ini.
            </Text>
          }
          renderItem={({ item }) => (
            <View style={[styles.orderCard, { backgroundColor: cardBg, borderColor: border }]}>
              <View style={styles.orderHeader}>
                <View
                  style={[
                    styles.badge,
                    { backgroundColor: item.status === "completed" ? "#059669" : "#d97706" },
                  ]}
                >
                  <Text style={styles.badgeText}>
                    {item.status === "completed" ? "SELESAI" : "PENDING"}
                  </Text>
                </View>
                <Text style={[styles.priceText, { color: "#2563eb" }]}>
                  {formatRupiah(item.total_price)}
                </Text>
              </View>

              <Text style={[styles.itemsText, { color: textMain }]}>{item.items_summary}</Text>
              <Text style={[styles.dateText, { color: textSub }]}>
                {new Date(item.created_at).toLocaleString("id-ID")}
              </Text>

              <View style={styles.actionRow}>
                <Pressable
                  style={[styles.actionBtn, { backgroundColor: "#2563eb" }]}
                  onPress={() => handleToggleStatus(item)}
                >
                  <Text style={styles.actionBtnText}>
                    {item.status === "pending" ? "Tandai Selesai" : "Ubah ke Pending"}
                  </Text>
                </Pressable>
                <Pressable
                  style={[styles.actionBtn, { backgroundColor: "#ef4444" }]}
                  onPress={() => handleDeleteOrder(item.id)}
                >
                  <Text style={styles.actionBtnText}>Hapus</Text>
                </Pressable>
              </View>
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  formCard: { padding: 14, borderRadius: 14, borderWidth: 1, marginBottom: 16 },
  sectionTitle: { fontSize: 14, fontWeight: "bold", marginBottom: 10 },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    marginBottom: 10,
  },
  addBtn: {
    backgroundColor: "#2563eb",
    paddingHorizontal: 18,
    justifyContent: "center",
    borderRadius: 10,
  },
  addBtnText: { color: "#fff", fontWeight: "bold", fontSize: 13 },
  orderCard: { padding: 14, borderRadius: 14, borderWidth: 1, marginBottom: 12 },
  orderHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  badgeText: { color: "#fff", fontSize: 10, fontWeight: "bold" },
  priceText: { fontSize: 15, fontWeight: "bold" },
  itemsText: { fontSize: 14, fontWeight: "600", marginBottom: 4 },
  dateText: { fontSize: 11, marginBottom: 12 },
  actionRow: { flexDirection: "row", gap: 8 },
  actionBtn: { flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: "center" },
  actionBtnText: { color: "#fff", fontSize: 12, fontWeight: "bold" },
});