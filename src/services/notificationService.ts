import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

// ==========================================
// 1. KONFIGURASI NOTIFICATION HANDLER
// ==========================================

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

// ==========================================
// 2. KONFIGURASI CHANNEL ANDROID
// ==========================================

async function setupNotificationChannel(): Promise<boolean> {
  if (Platform.OS !== "android") {
    return true;
  }

  if (!Device.isDevice) {
    return false;
  }

  try {
    await Notifications.setNotificationChannelAsync("default", {
      name: "FlavorTrack Notifications",
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#2563eb",
      sound: "default",
    });

    console.log("Notification channel berhasil dibuat.");

    return true;
  } catch (error) {
    console.warn(
      "Notification channel gagal dibuat. Melanjutkan proses:",
      error,
    );

    // Jangan menghentikan aplikasi jika channel gagal.
    return false;
  }
}

// ==========================================
// 3. MEMINTA IZIN NOTIFIKASI
// ==========================================

export async function requestNotificationPermission(): Promise<boolean> {
  if (Platform.OS === "web") {
    console.log("Notifikasi native tidak tersedia di web.");
    return false;
  }

  if (!Device.isDevice) {
    console.log("Notifikasi membutuhkan perangkat fisik.");
    return false;
  }

  try {
    // Buat channel Android terlebih dahulu.
    // Jika gagal, proses izin tetap dilanjutkan.
    if (Platform.OS === "android") {
      await setupNotificationChannel();
    }

    const { status: existingStatus } =
      await Notifications.getPermissionsAsync();

    let finalStatus = existingStatus;

    if (existingStatus !== "granted") {
      const { status } = await Notifications.requestPermissionsAsync();

      finalStatus = status;
    }

    if (finalStatus !== "granted") {
      console.log("Izin notifikasi tidak diberikan.");
      return false;
    }

    console.log("Izin notifikasi berhasil diberikan.");

    return true;
  } catch (error) {
    console.error("Gagal meminta izin notifikasi:", error);
    return false;
  }
}

// ==========================================
// 4. REGISTRASI EXPO PUSH NOTIFICATION
// ==========================================

export async function registerForPushNotifications(): Promise<string | null> {
  if (Platform.OS === "web") {
    return null;
  }

  if (!Device.isDevice) {
    console.log("Push notification membutuhkan perangkat fisik.");
    return null;
  }

  try {
    const hasPermission = await requestNotificationPermission();

    if (!hasPermission) {
      return null;
    }

    // Mengambil project ID dari konfigurasi Expo.
    const projectId =
      Constants.expoConfig?.extra?.eas?.projectId ??
      Constants.easConfig?.projectId;

    if (!projectId) {
      console.warn(
        "EAS Project ID belum ditemukan. Periksa konfigurasi app.json.",
      );
      return null;
    }

    const token = (
      await Notifications.getExpoPushTokenAsync({
        projectId,
      })
    ).data;

    console.log("Expo Push Token:", token);

    return token;
  } catch (error) {
    console.error("Gagal mendaftarkan Push Notification:", error);

    return null;
  }
}

// ==========================================
// 5. MENGIRIM LOCAL NOTIFICATION LANGSUNG
// ==========================================

export async function sendLocalNotification(): Promise<string | null> {
  try {
    const hasPermission = await requestNotificationPermission();

    if (!hasPermission) {
      return null;
    }

    const notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title: "FlavorTrack 🍽️",
        body: "Selamat datang kembali di FlavorTrack!",
        sound: "default",
        data: {
          screen: "index",
          type: "welcome",
        },
      },
      trigger: null,
    });

    console.log("Local Notification berhasil dikirim:", notificationId);

    return notificationId;
  } catch (error) {
    console.error("Gagal mengirim Local Notification:", error);

    return null;
  }
}

// ==========================================
// 6. MENJADWALKAN LOCAL NOTIFICATION
// ==========================================

export async function scheduleNotification(): Promise<string | null> {
  try {
    const hasPermission = await requestNotificationPermission();

    if (!hasPermission) {
      return null;
    }

    const notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title: "FlavorTrack 🍽️",
        body: "Jangan lupa cek menu favoritmu hari ini!",
        sound: "default",
        data: {
          screen: "index",
          type: "reminder",
        },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: 10,
        repeats: false,
      },
    });

    console.log("Notifikasi berhasil dijadwalkan:", notificationId);

    return notificationId;
  } catch (error) {
    console.error("Gagal menjadwalkan notifikasi:", error);

    return null;
  }
}

// ==========================================
// 7. MEMBATALKAN NOTIFIKASI BERDASARKAN ID
// ==========================================

export async function cancelNotification(
  notificationId: string,
): Promise<boolean> {
  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);

    console.log("Notifikasi berhasil dibatalkan:", notificationId);

    return true;
  } catch (error) {
    console.error("Gagal membatalkan notifikasi:", error);

    return false;
  }
}

// ==========================================
// 8. MEMBATALKAN SEMUA NOTIFIKASI TERJADWAL
// ==========================================

export async function cancelAllNotifications(): Promise<boolean> {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();

    console.log("Semua notifikasi terjadwal berhasil dibatalkan.");

    return true;
  } catch (error) {
    console.error("Gagal membatalkan notifikasi:", error);

    return false;
  }
}

// ==========================================
// 9. MELIHAT DAFTAR NOTIFIKASI TERJADWAL
// ==========================================

export async function getScheduledNotifications() {
  try {
    const notifications =
      await Notifications.getAllScheduledNotificationsAsync();

    console.log("Daftar notifikasi terjadwal:", notifications);

    return notifications;
  } catch (error) {
    console.error("Gagal mengambil daftar notifikasi:", error);

    return [];
  }
}
