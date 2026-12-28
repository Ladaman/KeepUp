export type NotificationState = NotificationPermission | 'unsupported';

export function notificationState(): NotificationState {
  return 'Notification' in window ? Notification.permission : 'unsupported';
}

export async function requestNotificationPermission(): Promise<NotificationState> {
  if (!('Notification' in window)) return 'unsupported';
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

/**
 * Shows a notification through the service worker when one is active (required on Android,
 * where `new Notification()` throws), falling back to the page-level API (desktop dev mode).
 */
export async function showNotification(title: string, options: NotificationOptions = {}): Promise<boolean> {
  if (notificationState() !== 'granted') return false;
  const fullOptions: NotificationOptions = { icon: `${import.meta.env.BASE_URL}pwa-192x192.png`, ...options };
  try {
    const registration = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : undefined;
    if (registration?.active) {
      await registration.showNotification(title, fullOptions);
      return true;
    }
    new Notification(title, fullOptions);
    return true;
  } catch {
    return false;
  }
}

type BadgingNavigator = Navigator & {
  setAppBadge?: (count?: number) => Promise<void>;
  clearAppBadge?: () => Promise<void>;
};

export function setAppBadge(count: number) {
  const nav = navigator as BadgingNavigator;
  if (count > 0) nav.setAppBadge?.(count).catch(() => {});
  else nav.clearAppBadge?.().catch(() => {});
}
