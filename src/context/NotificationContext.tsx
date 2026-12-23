import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import { useRouter } from "expo-router";

import {
  registerForPushNotificationsWithStatus,
  resolveNotificationRoute,
} from "../services/notificationService";

export interface NotificationSummary {
  title: string;
  body: string;
  data: Record<string, unknown>;
  timestamp: string;
  route?: string;
}

interface NotificationContextType {
  pushToken: string | null;
  pushTokenError: string | null;
  isRegisteringPush: boolean;
  lastNotification: NotificationSummary | null;
  lastResponse: NotificationSummary | null;
  refreshPushToken: () => Promise<void>;
}

const NotificationContext = createContext<NotificationContextType>({
  pushToken: null,
  pushTokenError: null,
  isRegisteringPush: false,
  lastNotification: null,
  lastResponse: null,
  refreshPushToken: async () => {},
});

function toNotificationSummary(
  notification: Notifications.Notification,
  route?: string,
): NotificationSummary {
  const { content } = notification.request;
  return {
    title: content.title ?? "(Tanpa judul)",
    body: content.body ?? "",
    data: (content.data ?? {}) as Record<string, unknown>,
    timestamp: new Date().toLocaleTimeString("id-ID"),
    ...(route ? { route } : {}),
  };
}

export function NotificationProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();

  const [pushToken, setPushToken] = useState<string | null>(null);
  const [pushTokenError, setPushTokenError] = useState<string | null>(null);
  const [isRegisteringPush, setIsRegisteringPush] = useState(false);
  const [lastNotification, setLastNotification] =
    useState<NotificationSummary | null>(null);
  const [lastResponse, setLastResponse] = useState<NotificationSummary | null>(
    null,
  );

  // Hindari menavigasi ulang respons notifikasi yang sama (terutama saat cold start)
  const lastHandledResponseIdRef = useRef<string | null>(null);
  const navigationTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const refreshPushToken = useCallback(async () => {
    setIsRegisteringPush(true);
    try {
      const result = await registerForPushNotificationsWithStatus();
      setPushToken(result.token);
      setPushTokenError(result.error);
    } finally {
      setIsRegisteringPush(false);
    }
  }, []);

  const handleNotificationResponse = useCallback(
    (response: Notifications.NotificationResponse) => {
      const responseId = response.notification.request.identifier;
      if (lastHandledResponseIdRef.current === responseId) {
        return;
      }
      lastHandledResponseIdRef.current = responseId;

      const rawData = response.notification.request.content.data as
        | Record<string, unknown>
        | undefined;
      const target = resolveNotificationRoute(rawData);

      console.log(
        "Notifikasi ditekan. Routing ke:",
        target.pathname,
        target.params ?? {},
      );

      setLastResponse(
        toNotificationSummary(response.notification, target.pathname),
      );

      if (navigationTimerRef.current) {
        clearTimeout(navigationTimerRef.current);
      }

      // Tunda sebentar agar transisi Activity Android / Stack Expo Router siap
      navigationTimerRef.current = setTimeout(() => {
        try {
          if (target.params) {
            router.push({
              pathname: target.pathname as any,
              params: target.params,
            });
          } else {
            router.push(target.pathname as any);
          }
        } catch (error) {
          console.error("Gagal melakukan routing dari notifikasi:", error);
        }
      }, 150);
    },
    [router],
  );

  // 1. Registrasi Expo Push Token saat masuk ke grup (app)
  useEffect(() => {
    refreshPushToken();
  }, [refreshPushToken]);

  // 2. Penerima notifikasi (foreground & tap / routing dalam aplikasi)
  useEffect(() => {
    if (Platform.OS === "web") {
      return;
    }

    // Cek apabila aplikasi dibuka dari ketukan notifikasi (cold start)
    const initialResponse = Notifications.getLastNotificationResponse();
    if (initialResponse) {
      handleNotificationResponse(initialResponse);
      Notifications.clearLastNotificationResponse();
    }

    // Listener saat notifikasi masuk ketika aplikasi terbuka (foreground)
    const receivedSubscription = Notifications.addNotificationReceivedListener(
      (notification) => {
        console.log("Notifikasi diterima (foreground):", {
          title: notification.request.content.title,
          body: notification.request.content.body,
          data: notification.request.content.data,
        });
        setLastNotification(toNotificationSummary(notification));
      },
    );

    // Listener saat pengguna mengetuk notifikasi (background/foreground)
    const responseSubscription =
      Notifications.addNotificationResponseReceivedListener((response) => {
        handleNotificationResponse(response);
      });

    return () => {
      receivedSubscription.remove();
      responseSubscription.remove();
      if (navigationTimerRef.current) {
        clearTimeout(navigationTimerRef.current);
      }
    };
  }, [handleNotificationResponse]);

  return (
    <NotificationContext.Provider
      value={{
        pushToken,
        pushTokenError,
        isRegisteringPush,
        lastNotification,
        lastResponse,
        refreshPushToken,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export const useNotifications = () => useContext(NotificationContext);
