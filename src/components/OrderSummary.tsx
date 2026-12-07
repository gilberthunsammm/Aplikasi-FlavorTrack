import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import * as Haptics from "expo-haptics";

import { getStyles } from "../constants/styles";
import {
  CartItem,
  formatRupiah,
  hitungTotal,
} from "../constants/utils";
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
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const styles = getStyles(isDarkMode);

  if (cartData.length === 0) return null;

  const totalBelanja = hitungTotal(cartData);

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
      Alert.alert(
        "Sesi tidak ditemukan",
        "Silakan login kembali."
      );
      return;
    }

    setIsSaving(true);

    try {
      const itemsSummary = cartData
        .map((item) => `${item.qty}x ${item.name}`)
        .join(", ");

      const { error } = await supabase
        .from("orders")
        .insert([
          {
            user_id: userId,
            items_summary: itemsSummary,
            total_price: totalBelanja,
            status: "pending",
          },
        ]);

      if (error) {
        Alert.alert(
          "Gagal menyimpan pesanan",
          error.message
        );
      } else {

        // HAPTIC: HP BERGETAR KETIKA PESANAN BERHASIL
        try {
          await Haptics.notificationAsync(
            Haptics.NotificationFeedbackType.Success
          );
        } catch (hapticError) {
          console.log(
            "Haptic tidak tersedia:",
            hapticError
          );
        }

        setIsModalVisible(false);
        onClearCart();

        Alert.alert(
          "Pesanan Tersimpan!",
          "Pesananmu sudah tercatat di Riwayat Pesanan (Supabase)."
        );
      }
    } catch (err) {
      Alert.alert(
        "Kesalahan Jaringan",
        "Gagal terhubung ke server Supabase."
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <View style={styles.summaryContainer}>
      {cartData.map((item) => (
        <View
          key={item.id}
          style={styles.summaryItemRow}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              flex: 1,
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
                { marginHorizontal: 10 },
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

      <View style={styles.summaryTotalRow}>
        <Text style={styles.summaryTotalText}>
          Total Pembayaran
        </Text>

        <Text
          style={[
            styles.summaryTotalText,
            { color: "#059669" },
          ]}
        >
          {formatRupiah(totalBelanja)}
        </Text>
      </View>

      <Pressable
        style={styles.checkoutButton}
        onPress={() => setIsModalVisible(true)}
      >
        <Text style={styles.checkoutText}>
          Pesan Sekarang
        </Text>
      </Pressable>

      {/* MODAL STRUK PEMBAYARAN */}
      <Modal
        visible={isModalVisible}
        transparent={true}
        animationType="fade"
      >
        <View style={styles.modalOverlay}>
          <View style={styles.receiptContainer}>
            <Text style={styles.receiptHeader}>
              FlavorTrack
            </Text>

            <Text style={styles.receiptDate}>
              {currentDate}
            </Text>

            <View style={styles.receiptDivider} />

            {cartData.map((item) => (
              <View
                key={`receipt-${item.id}`}
                style={styles.summaryItemRow}
              >
                <Text style={styles.receiptItemText}>
                  {item.qty}x {item.name}
                </Text>

                <Text style={styles.receiptItemText}>
                  {formatRupiah(item.price * item.qty)}
                </Text>
              </View>
            ))}

            <View style={styles.receiptDivider} />

            <View style={styles.summaryTotalRow}>
              <Text style={styles.summaryTotalText}>
                Total
              </Text>

              <Text style={styles.receiptTotalText}>
                {formatRupiah(totalBelanja)}
              </Text>
            </View>

            <Text style={styles.receiptFooter}>
              Terima kasih atas pesanan Anda!
            </Text>

            <TouchableOpacity
              style={[
                styles.doneButton,
                isSaving && { opacity: 0.7 },
              ]}
              disabled={isSaving}
              onPress={handleConfirmOrder}
            >
              {isSaving ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text style={styles.doneButtonText}>
                  Selesai & Bayar
                </Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={{
                marginTop: 10,
                alignItems: "center",
              }}
              disabled={isSaving}
              onPress={() => setIsModalVisible(false)}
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
      </Modal>
    </View>
  );
};

export default OrderSummary;
