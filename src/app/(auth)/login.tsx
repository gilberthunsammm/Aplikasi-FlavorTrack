import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ActivityIndicator,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { supabase } from "../../lib/supabase";

export default function LoginScreen() {
  // State untuk menyimpan input formulir pengguna
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");

  // State untuk beralih antara mode Login (false) dan Register (true)
  const [isRegistering, setIsRegistering] = useState(false);

  // State untuk indikator loading tombol dan umpan balik pesan error/sukses
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Fungsi utama untuk memproses Login atau Pendaftaran ke Supabase Auth
  const handleAuth = async () => {
    // Reset pesan notifikasi setiap kali tombol ditekan
    setErrorMsg(null);
    setSuccessMsg(null);

    // Sanitasi input: menghapus spasi berlebih di awal/akhir teks
    const cleanEmail = email.trim();
    const cleanName = fullName.trim();

    // Validasi 1: Pastikan email dan kata sandi tidak kosong
    if (!cleanEmail || !password) {
      setErrorMsg("Email dan kata sandi wajib diisi.");
      return;
    }

    // Validasi 2: Minimal panjang kata sandi sesuai standar keamanan Supabase (6 karakter)
    if (password.length < 6) {
      setErrorMsg("Kata sandi minimal 6 karakter.");
      return;
    }

    // Validasi 3: Nama lengkap wajib diisi khusus saat pengguna mendaftar akun baru
    if (isRegistering && !cleanName) {
      setErrorMsg("Nama lengkap wajib diisi saat mendaftar.");
      return;
    }

    // Aktifkan indikator loading dan nonaktifkan tombol agar tidak terjadi double-submit
    setLoading(true);
    try {
      if (isRegistering) {
        // Proses Registrasi akun baru ke Supabase Auth beserta metadata profil pengguna
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: {
              full_name: cleanName,
              role: "customer",
            },
          },
        });

        if (error) {
          // Tampilkan pesan error dari Supabase (misal: email sudah terdaftar)
          setErrorMsg(error.message);
        } else if (data.session) {
          // Jika Confirm Email mati, sesi langsung terbentuk dan Route Guard akan mengarahkan ke Beranda
          setSuccessMsg("Pendaftaran berhasil! Mengarahkan ke FlavorTrack...");
        } else {
          // Fallback jika verifikasi email diaktifkan di dashboard Supabase
          setSuccessMsg("Akun berhasil dibuat! Silakan masuk dengan email dan sandi Anda.");
          setIsRegistering(false);
        }
      } else {
        // Proses Login menggunakan email dan kata sandi yang sudah terdaftar
        const { error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

        if (error) {
          // Tampilkan pesan error jika kredensial salah atau akun tidak ditemukan
          setErrorMsg(error.message);
        }
      }
    } catch (err: any) {
      // Penanganan error jika koneksi internet terputus
      setErrorMsg("Terjadi kesalahan jaringan. Coba lagi.");
    } finally {
      // Matikan indikator loading setelah proses selesai (baik berhasil maupun gagal)
      setLoading(false);
    }
  };

  return (
    // KeyboardAvoidingView mencegah form tertutup keyboard saat mengetik di perangkat mobile
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={styles.card}>
        <Text style={styles.brand}>FlavorTrack</Text>
        <Text style={styles.title}>
          {isRegistering ? "Buat Akun Baru" : "Masuk ke Akun"}
        </Text>
        <Text style={styles.subtitle}>
          {isRegistering
            ? "Daftar untuk memesan menu dan menyimpan riwayat pesananmu."
            : "Masuk dengan akun terdaftar untuk mulai memesan."}
        </Text>

        {/* Input Nama Lengkap hanya ditampilkan saat pengguna memilih mode Daftar (Register) */}
        {isRegistering && (
          <View style={styles.inputGroup}>
            <Text style={styles.label}>NAMA LENGKAP</Text>
            <TextInput
              style={styles.input}
              placeholder="Masukkan nama panggilan/lengkap"
              placeholderTextColor="#64748b"
              value={fullName}
              onChangeText={setFullName}
              autoCapitalize="words"
            />
          </View>
        )}

        {/* Input Email dengan keyboard khusus email dan tanpa huruf kapital otomatis */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>EMAIL</Text>
          <TextInput
            style={styles.input}
            placeholder="nama@email.com"
            placeholderTextColor="#64748b"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />
        </View>

        {/* Input Kata Sandi dengan secureTextEntry agar karakter disembunyikan */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>KATA SANDI</Text>
          <TextInput
            style={styles.input}
            placeholder="Minimal 6 karakter"
            placeholderTextColor="#64748b"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
          />
        </View>

        {/* Kotak notifikasi error (ditampilkan secara kondisional jika errorMsg tidak null) */}
        {errorMsg && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{errorMsg}</Text>
          </View>
        )}

        {/* Kotak notifikasi sukses (ditampilkan secara kondisional jika successMsg tidak null) */}
        {successMsg && (
          <View style={styles.successBox}>
            <Text style={styles.successText}>{successMsg}</Text>
          </View>
        )}

        {/* Tombol Submit utama: menampilkan spinner ActivityIndicator saat loading */}
        <Pressable
          style={[styles.button, loading && styles.buttonDisabled]}
          onPress={handleAuth}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={styles.buttonText}>
              {isRegistering ? "Daftar Sekarang" : "Masuk"}
            </Text>
          )}
        </Pressable>

        {/* Tombol untuk berpindah mode antara form Login dan form Register */}
        <Pressable
          style={styles.switchBtn}
          disabled={loading}
          onPress={() => {
            setIsRegistering(!isRegistering);
            setErrorMsg(null);
            setSuccessMsg(null);
          }}
        >
          <Text style={styles.switchText}>
            {isRegistering
              ? "Sudah punya akun? Masuk di sini"
              : "Belum punya akun? Daftar di sini"}
          </Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

// Styling komponen menggunakan tema gelap (Dark Slate) agar kontras dan nyaman dibaca
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0f172a",
    justifyContent: "center",
    padding: 20,
  },
  card: {
    backgroundColor: "#1e293b",
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: "#334155",
  },
  brand: {
    fontSize: 13,
    fontWeight: "bold",
    color: "#3b82f6",
    letterSpacing: 1.5,
    textTransform: "uppercase",
    textAlign: "center",
    marginBottom: 6,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#f8fafc",
    textAlign: "center",
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 13,
    color: "#94a3b8",
    textAlign: "center",
    marginBottom: 22,
  },
  inputGroup: { marginBottom: 14 },
  label: {
    fontSize: 11,
    fontWeight: "bold",
    color: "#94a3b8",
    marginBottom: 6,
    letterSpacing: 0.8,
  },
  input: {
    backgroundColor: "#0f172a",
    borderWidth: 1,
    borderColor: "#334155",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: "#f8fafc",
    fontSize: 14,
  },
  errorBox: {
    backgroundColor: "rgba(239, 68, 68, 0.15)",
    borderColor: "#ef4444",
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    marginBottom: 14,
  },
  errorText: { color: "#fca5a5", fontSize: 13, textAlign: "center" },
  successBox: {
    backgroundColor: "rgba(16, 185, 129, 0.15)",
    borderColor: "#10b981",
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    marginBottom: 14,
  },
  successText: { color: "#6ee7b7", fontSize: 13, textAlign: "center" },
  button: {
    backgroundColor: "#2563eb",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 6,
  },
  buttonDisabled: { opacity: 0.7 },
  buttonText: { color: "#ffffff", fontWeight: "bold", fontSize: 15 },
  switchBtn: { marginTop: 18, alignItems: "center" },
  switchText: { color: "#93c5fd", fontSize: 13, fontWeight: "600" },
});