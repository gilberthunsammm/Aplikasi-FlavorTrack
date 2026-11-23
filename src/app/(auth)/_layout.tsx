import { Stack } from "expo-router";

// Layout khusus untuk grup rute autentikasi (/(auth))
// Menggunakan Stack Navigator tanpa header bawaan agar tampilan Login/Register layar penuh
export default function AuthLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}