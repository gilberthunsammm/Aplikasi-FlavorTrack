
import { Stack } from "expo-router";

import { NotificationProvider } from "../../context/NotificationContext";
// Memuat konfigurasi Notification Handler sejak aplikasi dibuka
import "../../services/notificationService";

export default function AppLayout() {
  return (
    <NotificationProvider>
      <Stack>
        <Stack.Screen
          name="index"
          options={{ headerShown: false }}
        />

        <Stack.Screen
          name="detail"
          options={{ title: "Detail & Promo" }}
        />

        <Stack.Screen
          name="orders"
          options={{ title: "Riwayat Pesanan" }}
        />
      </Stack>
    </NotificationProvider>
  );
}
