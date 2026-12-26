
import React, { useState } from 'react';

import { Image } from 'expo-image';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ActivityIndicator,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';

import { supabase } from '../../lib/supabase';

export default function LoginScreen() {
  // State formulir
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');

  // Mode login atau register
  const [isRegistering, setIsRegistering] = useState(false);

  // State loading dan pesan
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Proses login dan registrasi
  const handleAuth = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);

    const cleanEmail = email.trim().toLowerCase();
    const cleanName = fullName.trim();

    // Validasi email dan password
    if (!cleanEmail || !password) {
      setErrorMsg('Email dan kata sandi wajib diisi.');
      return;
    }

    // Validasi format email
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(cleanEmail)) {
      setErrorMsg('Format email tidak valid.');
      return;
    }

    // Validasi password
    if (password.length < 6) {
      setErrorMsg('Kata sandi minimal 6 karakter.');
      return;
    }

    // Validasi nama ketika register
    if (isRegistering && !cleanName) {
      setErrorMsg('Nama lengkap wajib diisi.');
      return;
    }

    setLoading(true);

    try {
      if (isRegistering) {
        // REGISTER
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password: password,
          options: {
            data: {
              full_name: cleanName,
              role: 'customer',
            },
          },
        });

        if (error) {
          setErrorMsg(error.message);
          return;
        }

        if (data.session) {
          setSuccessMsg(
            'Pendaftaran berhasil! Silakan tunggu pengalihan ke halaman utama.'
          );
        } else {
          setSuccessMsg(
            'Akun berhasil dibuat. Silakan periksa email untuk verifikasi, kemudian login.'
          );

          setIsRegistering(false);
          setPassword('');
        }
      } else {
        // LOGIN
        const { error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password: password,
        });

        if (error) {
          setErrorMsg(error.message);
          return;
        }

        // AuthContext / Route Guard dapat mendeteksi sesi
        // dan mengarahkan pengguna ke halaman utama.
        setSuccessMsg('Login berhasil! Selamat datang di FlavorTrack.');
      }
    } catch (err: unknown) {
      console.error('Authentication Error:', err);

      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Terjadi kesalahan jaringan. Silakan coba lagi.'
      );
    } finally {
      setLoading(false);
    }
  };

  // Tampilan halaman
  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.card}>
          <Image
            source={require('../../../assets/images/flavortrack-logo.png')}
            style={styles.logo}
            contentFit="cover"
          />

          <Text style={styles.brand}>FlavorTrack</Text>

          <Text style={styles.title}>
            {isRegistering ? 'Buat Akun Baru' : 'Masuk ke Akun'}
          </Text>

          <Text style={styles.subtitle}>
            {isRegistering
              ? 'Daftar untuk memesan menu dan menyimpan riwayat pesananmu.'
              : 'Masuk dengan akun terdaftar untuk mulai memesan.'}
          </Text>

          {/* INPUT NAMA */}
          {isRegistering && (
            <View style={styles.inputGroup}>
              <Text style={styles.label}>NAMA LENGKAP</Text>

              <TextInput
                style={styles.input}
                placeholder="Masukkan nama lengkap"
                placeholderTextColor="#64748b"
                value={fullName}
                onChangeText={setFullName}
                autoCapitalize="words"
                editable={!loading}
              />
            </View>
          )}

          {/* INPUT EMAIL */}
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
              editable={!loading}
            />
          </View>

          {/* INPUT PASSWORD */}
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
              editable={!loading}
            />
          </View>

          {/* PESAN ERROR */}
          {errorMsg && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>
                {errorMsg}
              </Text>
            </View>
          )}

          {/* PESAN SUKSES */}
          {successMsg && (
            <View style={styles.successBox}>
              <Text style={styles.successText}>
                {successMsg}
              </Text>
            </View>
          )}

          {/* TOMBOL LOGIN / REGISTER */}
          <Pressable
            style={[
              styles.button,
              loading && styles.buttonDisabled,
            ]}
            onPress={handleAuth}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.buttonText}>
                {isRegistering ? 'Daftar Sekarang' : 'Masuk'}
              </Text>
            )}
          </Pressable>

          {/* PINDAH MODE LOGIN / REGISTER */}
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
                ? 'Sudah punya akun? Masuk di sini'
                : 'Belum punya akun? Daftar di sini'}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// STYLING
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
  },

  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },

  card: {
    backgroundColor: '#1e293b',
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: '#334155',
  },

  brand: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#3b82f6',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    textAlign: 'center',
    marginBottom: 6,
  },

  logo: {
    width: 88,
    height: 88,
    borderRadius: 20,
    alignSelf: 'center',
    marginBottom: 14,
  },

  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#f8fafc',
    textAlign: 'center',
    marginBottom: 6,
  },

  subtitle: {
    fontSize: 13,
    color: '#94a3b8',
    textAlign: 'center',
    marginBottom: 22,
    lineHeight: 20,
  },

  inputGroup: {
    marginBottom: 14,
  },

  label: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#94a3b8',
    marginBottom: 6,
    letterSpacing: 0.8,
  },

  input: {
    backgroundColor: '#0f172a',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: '#f8fafc',
    fontSize: 14,
  },

  errorBox: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderColor: '#ef4444',
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    marginBottom: 14,
  },

  errorText: {
    color: '#fca5a5',
    fontSize: 13,
    textAlign: 'center',
  },

  successBox: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderColor: '#10b981',
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    marginBottom: 14,
  },

  successText: {
    color: '#6ee7b7',
    fontSize: 13,
    textAlign: 'center',
  },

  button: {
    backgroundColor: '#2563eb',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 6,
  },

  buttonDisabled: {
    opacity: 0.7,
  },

  buttonText: {
    color: '#ffffff',
    fontWeight: 'bold',
    fontSize: 15,
  },

  switchBtn: {
    marginTop: 18,
    alignItems: 'center',
  },

  switchText: {
    color: '#93c5fd',
    fontSize: 13,
    fontWeight: '600',
  },
});
