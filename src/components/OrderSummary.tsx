import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import * as Haptics from "expo-haptics";

import { getStyles } from "../constants/styles";
import { CartItem, formatRupiah, hitungTotal } from "../constants/utils";
import { supabase } from "../lib/supabase";

interface OrderSummaryProps {
  cartData: CartItem[];
  onDecrease: (id: string) => void;
  onClearCart: () => void;
  isDarkMode: boolean;
  userId?: string;
}

const OrderSummary = ({
  cartData,
  onDecrease,
  onClearCart,
  isDarkMode,
  userId,
}: OrderSummaryProps) => {
  const [activeModal, setActiveModal] = useState<"none" | "cart" | "receipt">(
    "none",
  );
  const [isSaving, setIsSaving] = useState(false);

  const styles = getStyles(isDarkMode);

  // Reset modal jika keranjang kosong agar tidak terbuka otomatis saat tambah item baru
  useEffect(() => {
    if (cartData.length === 0 && activeModal !== "none") {
      setActiveModal("none");
    }
  }, [cartData.length, activeModal]);

  if (cartData.length === 0) return null;

  const totalBelanja = hitungTotal(cartData);
  const totalQty = cartData.reduce((sum, item) => sum + item.qty, 0);

  const currentDate = new Date().toLocaleString("id-ID", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  // KONFIRMASI PESANAN + HAPTIC FEEDBACK
  const handleConfirmOrder = async () => {
    if (!userId) {
      Alert.alert("Sesi tidak ditemukan", "Silakan login kembali.");
      return;
    }

    setIsSaving(true);

    try {
      const itemsSummary = cartData
        .map((item) => `${item.qty}x ${item.name}`)
        .join(", ");

      const { error } = await supabase.from("orders").insert([
        {
          user_id: userId,
          items_summary: itemsSummary,
          total_price: totalBelanja,
          status: "pending",
        },
      ]);

      if (error) {
        Alert.alert("Gagal menyimpan pesanan", error.message);
      } else {
        // HAPTIC: HP BERGETAR KETIKA PESANAN BERHASIL
        try {
          await Haptics.notificationAsync(
            Haptics.NotificationFeedbackType.Success,
          );
        } catch (hapticError) {
          console.log("Haptic tidak tersedia:", hapticError);
        }

        setActiveModal("none");
        onClearCart();

        Alert.alert(
          "Pesanan Tersimpan!",
          "Pesananmu sudah tercatat di Riwayat Pesanan (Supabase).",
        );
      }
    } catch (err) {
      Alert.alert("Kesalahan Jaringan", "Gagal terhubung ke server Supabase.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      {/* STICKY BAR MELAYANG DI LAYAR (TIDAK PERLU SCROLL KE BAWAH) */}
      <View
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 999,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: 16,
          paddingTop: 12,
          paddingBottom: 18,
          backgroundColor: isDarkMode ? "#1e293b" : "#ffffff",
          borderTopWidth: 1,
          borderTopColor: isDarkMode ? "#334155" : "#e2e8f0",
          elevation: 20,
          shadowColor: "#000",
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.15,
          shadowRadius: 6,
        }}
      >
        <View style={{ flex: 1, marginRight: 12 }}>
          <Text
            style={{
              fontSize: 12,
              color: isDarkMode ? "#94a3b8" : "#64748b",
            }}
          >
            {totalQty} item di keranjang
          </Text>
          <Text
            style={{
              fontSize: 16,
              fontWeight: "bold",
              color: "#059669",
            }}
          >
            {formatRupiah(totalBelanja)}
          </Text>
        </View>

        <Pressable
          style={{
            backgroundColor: "#2563eb",
            paddingHorizontal: 18,
            paddingVertical: 11,
            borderRadius: 10,
          }}
          onPress={() => setActiveModal("cart")}
        >
          <Text
            style={{
              color: "#ffffff",
              fontWeight: "bold",
              fontSize: 14,
            }}
          >
            Lihat Pesanan
          </Text>
        </Pressable>
      </View>

      {/* MODAL KERANJANG (BOTTOM SHEET) & STRUK PEMBAYARAN */}
      <Modal
        visible={activeModal !== "none"}
        transparent={true}
        animationType="fade"
        onRequestClose={() => {
          if (!isSaving) setActiveModal("none");
        }}
      >
        {activeModal === "cart" ? (
          <View
            style={{
              flex: 1,
              backgroundColor: "rgba(0,0,0,0.5)",
              justifyContent: "flex-end",
            }}
          >
            <Pressable
              style={{ flex: 1 }}
              onPress={() => setActiveModal("none")}
            />

            <View
              style={{
                backgroundColor: isDarkMode ? "#1e293b" : "#ffffff",
                borderTopLeftRadius: 20,
                borderTopRightRadius: 20,
                paddingHorizontal: 18,
                paddingTop: 12,
                paddingBottom: 24,
              }}
            >
              <View
                style={{
                  width: 40,
                  height: 4,
                  borderRadius: 2,
                  backgroundColor: isDarkMode ? "#475569" : "#cbd5e1",
                  alignSelf: "center",
                  marginBottom: 12,
                }}
              />

              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 12,
                }}
              >
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: "bold",
                    color: isDarkMode ? "#f8fafc" : "#0f172a",
                  }}
                >
                  Keranjang Pesanan ({totalQty})
                </Text>

                <TouchableOpacity onPress={() => setActiveModal("none")}>
                  <Text
                    style={{
                      color: isDarkMode ? "#94a3b8" : "#64748b",
                      fontSize: 13,
                      fontWeight: "600",
                    }}
                  >
                    Tutup
                  </Text>
                </TouchableOpacity>
              </View>

              <ScrollView
                style={{ maxHeight: 260 }}
                showsVerticalScrollIndicator={true}
              >
                {cartData.map((item) => (
                  <View key={item.id} style={styles.summaryItemRow}>
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        flex: 1,
                        marginRight: 8,
                      }}
                    >
                      <TouchableOpacity
                        style={styles.qtyBtn}
                        onPress={() => onDecrease(item.id)}
                      >
                        <Text style={styles.qtyBtnText}>-</Text>
                      </TouchableOpacity>

                      <Text
                        style={[
                          styles.itemText,
                          { marginHorizontal: 10, flexShrink: 1 },
                        ]}
                      >
                        {item.qty}x {item.name}
                      </Text>
                    </View>

                    <Text style={styles.itemText}>
                      {formatRupiah(item.price * item.qty)}
                    </Text>
                  </View>
                ))}
              </ScrollView>

              <View style={styles.summaryTotalRow}>
                <Text style={styles.summaryTotalText}>Total Pembayaran</Text>

                <Text style={[styles.summaryTotalText, { color: "#059669" }]}>
                  {formatRupiah(totalBelanja)}
                </Text>
              </View>

              <Pressable
                style={styles.checkoutButton}
                onPress={() => setActiveModal("receipt")}
              >
                <Text style={styles.checkoutText}>Pesan Sekarang</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <View style={styles.modalOverlay}>
            <View style={styles.receiptContainer}>
              <Text style={styles.receiptHeader}>FlavorTrack</Text>

              <Text style={styles.receiptDate}>{currentDate}</Text>

              <View style={styles.receiptDivider} />

              <ScrollView style={{ maxHeight: 220 }}>
                {cartData.map((item) => (
                  <View
                    key={`receipt-${item.id}`}
                    style={styles.summaryItemRow}
                  >
                    <Text
                      style={[
                        styles.receiptItemText,
                        { flexShrink: 1, marginRight: 8 },
                      ]}
                    >
                      {item.qty}x {item.name}
                    </Text>

                    <Text style={styles.receiptItemText}>
                      {formatRupiah(item.price * item.qty)}
                    </Text>
                  </View>
                ))}
              </ScrollView>

              <View style={styles.receiptDivider} />

              <View style={styles.summaryTotalRow}>
                <Text style={styles.summaryTotalText}>Total</Text>

                <Text style={styles.receiptTotalText}>
                  {formatRupiah(totalBelanja)}
                </Text>
              </View>

              <Text style={styles.receiptFooter}>
                Terima kasih atas pesanan Anda!
              </Text>

              <TouchableOpacity
                style={[styles.doneButton, isSaving && { opacity: 0.7 }]}
                disabled={isSaving}
                onPress={handleConfirmOrder}
              >
                {isSaving ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <Text style={styles.doneButtonText}>Selesai & Bayar</Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={{
                  marginTop: 10,
                  alignItems: "center",
                }}
                disabled={isSaving}
                onPress={() => setActiveModal("none")}
              >
                <Text
                  style={{
                    color: "#94a3b8",
                    fontSize: 13,
                  }}
                >
                  Batal
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </Modal>
    </>
  );
};

export default OrderSummary;
