import { isRunningInExpoGo } from "expo";
import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

export interface NotificationPayloadOptions {
  title?: string;
  body?: string;
  screen?: "index" | "detail" | "orders";
  type?: string;
  info?: string;
}

export interface PushRegistrationResult {
  token: string | null;
  error: string | null;
}

export interface NotificationRouteTarget {
  pathname: "/(app)" | "/(app)/detail" | "/(app)/orders";
  params?: Record<string, string>;
}

export interface RemotePushTestResult {
  success: boolean;
  error?: string;
}

// ==========================================
// 1. KONFIGURASI NOTIFICATION HANDLER
// ==========================================

Notifications.setNotificationHandler({
  handleNotification: async () => ({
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
    });

    console.log("Notification channel berhasil dibuat.");

    return true;
  } catch (error) {
    if (isRunningInExpoGo()) {
      console.log(
        "Notification channel dilewati di Expo Go (akan aktif di Development Build).",
      );
    } else {
      console.warn(
        "Notification channel gagal dibuat. Melanjutkan proses:",
        error,
      );
    }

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

export function getExpoPushProjectId(): string | null {
  const candidate =
    Constants.expoConfig?.extra?.eas?.projectId ??
    Constants.easConfig?.projectId ??
    process.env.EXPO_PUBLIC_EAS_PROJECT_ID;

  if (typeof candidate !== "string") {
    return null;
  }

  const trimmed = candidate.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export async function registerForPushNotificationsWithStatus(): Promise<PushRegistrationResult> {
  if (Platform.OS === "web") {
    return {
      token: null,
      error: "Push notification native tidak tersedia di platform web.",
    };
  }

  if (!Device.isDevice) {
    console.log("Push notification membutuhkan perangkat fisik.");
    return {
      token: null,
      error: "Push notification membutuhkan perangkat fisik (bukan emulator/simulator).",
    };
  }

  try {
    const hasPermission = await requestNotificationPermission();

    if (!hasPermission) {
      return {
        token: null,
        error: "Izin notifikasi belum diberikan oleh pengguna.",
      };
    }

    if (Platform.OS === "android" && isRunningInExpoGo()) {
      return {
        token: null,
        error:
          "Remote Push Notification di Android tidak didukung di Expo Go (sejak SDK 53). Gunakan Development Build untuk mendapatkan Expo Push Token.",
      };
    }

    const projectId = getExpoPushProjectId();

    if (!projectId) {
      console.warn(
        "EAS Project ID belum ditemukan. Periksa konfigurasi app.json.",
      );
      return {
        token: null,
        error:
          "EAS Project ID belum ditemukan di app.json (expo.extra.eas.projectId). Jalankan 'npx eas-cli init' untuk mengisinya.",
      };
    }

    const token = (
      await Notifications.getExpoPushTokenAsync({
        projectId,
      })
    ).data;

    console.log("Expo Push Token:", token);

    return {
      token,
      error: null,
    };
  } catch (error) {
    console.error("Gagal mendaftarkan Push Notification:", error);

    return {
      token: null,
      error:
        error instanceof Error
          ? error.message
          : "Gagal mendapatkan Expo Push Token.",
    };
  }
}

export async function registerForPushNotifications(): Promise<string | null> {
  const result = await registerForPushNotificationsWithStatus();
  return result.token;
}

// ==========================================
// 5. MENGIRIM LOCAL NOTIFICATION LANGSUNG
// ==========================================

export async function sendLocalNotification(
  options?: NotificationPayloadOptions,
): Promise<string | null> {
  try {
    const hasPermission = await requestNotificationPermission();

    if (!hasPermission) {
      return null;
    }

    const notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title: options?.title ?? "FlavorTrack 🍽️",
        body: options?.body ?? "Selamat datang kembali di FlavorTrack!",
        sound: "default",
        data: {
          screen: options?.screen ?? "index",
          type: options?.type ?? "welcome",
          ...(options?.info ? { info: options.info } : {}),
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

export async function scheduleNotification(
  seconds = 10,
  options?: NotificationPayloadOptions,
): Promise<string | null> {
  try {
    const hasPermission = await requestNotificationPermission();

    if (!hasPermission) {
      return null;
    }

    const notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title: options?.title ?? "FlavorTrack 🍽️",
        body: options?.body ?? "Jangan lupa cek menu favoritmu hari ini!",
        sound: "default",
        data: {
          screen: options?.screen ?? "orders",
          type: options?.type ?? "reminder",
          ...(options?.info ? { info: options.info } : {}),
        },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds,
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

// ==========================================
// 10. RESOLUSI RUTE DARI PAYLOAD NOTIFIKASI
// ==========================================

export function resolveNotificationRoute(
  rawData: Record<string, unknown> | undefined,
): NotificationRouteTarget {
  const data = rawData ?? {};
  const screenRaw =
    typeof data.screen === "string"
      ? data.screen
      : typeof data.route === "string"
        ? data.route
        : "";
  const screen = screenRaw.trim().toLowerCase();
  const type = typeof data.type === "string" ? data.type.trim().toLowerCase() : "";
  const info =
    typeof data.info === "string" && data.info.trim().length > 0
      ? data.info.trim()
      : "Promo spesial dari notifikasi FlavorTrack!";

  if (
    screen === "detail" ||
    screen === "/detail" ||
    screen === "/(app)/detail" ||
    type === "promo"
  ) {
    return {
      pathname: "/(app)/detail",
      params: { info, isDark: "false" },
    };
  }

  if (
    screen === "orders" ||
    screen === "/orders" ||
    screen === "/(app)/orders" ||
    type === "order" ||
    type === "reminder"
  ) {
    return {
      pathname: "/(app)/orders",
      params: { isDark: "false" },
    };
  }

  return {
    pathname: "/(app)",
  };
}

// ==========================================
// 11. PENGUJIAN REMOTE PUSH VIA EXPO PUSH API
// ==========================================

export async function sendTestRemotePush(
  expoPushToken: string,
  options?: NotificationPayloadOptions,
): Promise<RemotePushTestResult> {
  const token = expoPushToken.trim();

  if (!token) {
    return {
      success: false,
      error: "Expo Push Token masih kosong. Daftarkan token terlebih dahulu.",
    };
  }

  try {
    const response = await fetch("https://exp.host/--/api/v2/push/send", {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Accept-encoding": "gzip, deflate",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        to: token,
        sound: "default",
        title: options?.title ?? "FlavorTrack Promo! 🎉",
        body:
          options?.body ??
          "Ketuk notifikasi ini untuk membuka halaman Detail & Promo.",
        data: {
          screen: options?.screen ?? "detail",
          type: options?.type ?? "promo",
          info:
            options?.info ?? "Promo spesial dari Remote Push FlavorTrack!",
        },
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result?.errors?.[0]?.message ?? `HTTP error ${response.status}`,
      };
    }

    if (result?.data?.status === "error") {
      return {
        success: false,
        error:
          result?.data?.message ??
          "Server Expo menolak pengiriman push notification.",
      };
    }

    console.log("Test Remote Push terkirim:", result);

    return { success: true };
  } catch (error) {
    console.error("Gagal mengirim Test Remote Push:", error);

    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan jaringan saat mengirim remote push.",
    };
  }
}
