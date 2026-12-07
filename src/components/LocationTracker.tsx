import { useState } from "react";
import {
    ActivityIndicator,
    Alert,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

import * as Location from "expo-location";

export default function LocationTracker() {
  const [location, setLocation] = useState<Location.LocationObject | null>(
    null,
  );

  const [loading, setLoading] = useState(false);

  // Meminta izin dan mengambil lokasi GPS
  const handleGetLocation = async () => {
    try {
      setLoading(true);

      // Meminta izin lokasi kepada pengguna
      const permission = await Location.requestForegroundPermissionsAsync();

      if (permission.status !== "granted") {
        Alert.alert(
          "Izin Lokasi Ditolak",
          "FlavorTrack membutuhkan izin lokasi untuk mengambil koordinat GPS.",
        );
        return;
      }

      // Mengambil posisi GPS perangkat
      const currentLocation = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      setLocation(currentLocation);
    } catch (error) {
      console.error("Location Error:", error);

      Alert.alert(
        "Gagal Mengambil Lokasi",
        "Pastikan GPS perangkat aktif dan coba kembali.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>📍 My Location</Text>

      <Text style={styles.description}>
        Temukan lokasi Anda menggunakan GPS perangkat.
      </Text>

      <TouchableOpacity
        style={styles.button}
        onPress={handleGetLocation}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.buttonText}>Get Current Location</Text>
        )}
      </TouchableOpacity>

      {location && (
        <View style={styles.resultContainer}>
          <Text style={styles.resultTitle}>Location Information</Text>

          <Text style={styles.resultText}>
            Latitude: {location.coords.latitude.toFixed(6)}
          </Text>

          <Text style={styles.resultText}>
            Longitude: {location.coords.longitude.toFixed(6)}
          </Text>

          <Text style={styles.resultText}>
            Accuracy:{" "}
            {location.coords.accuracy !== null
              ? `${location.coords.accuracy.toFixed(2)} meter`
              : "Tidak tersedia"}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#FFFFFF",
    padding: 18,
    borderRadius: 16,
    marginVertical: 12,
    elevation: 3,
    shadowColor: "#000000",
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: {
      width: 0,
      height: 3,
    },
  },

  title: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#173D2B",
  },

  description: {
    fontSize: 13,
    color: "#718078",
    marginTop: 6,
    marginBottom: 16,
  },

  button: {
    backgroundColor: "#198754",
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
  },

  buttonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 14,
  },

  resultContainer: {
    backgroundColor: "#EFF8F1",
    padding: 14,
    borderRadius: 10,
    marginTop: 16,
  },

  resultTitle: {
    color: "#173D2B",
    fontWeight: "bold",
    fontSize: 15,
    marginBottom: 10,
  },

  resultText: {
    color: "#405B4A",
    fontSize: 13,
    marginBottom: 7,
  },
});
