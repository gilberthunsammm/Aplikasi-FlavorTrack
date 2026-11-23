import { Stack } from "expo-router";

export default function AppLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="detail" options={{ title: "Detail & Promo" }} />
      <Stack.Screen name="orders" options={{ title: "Riwayat Pesanan" }} />
    </Stack>
  );
}