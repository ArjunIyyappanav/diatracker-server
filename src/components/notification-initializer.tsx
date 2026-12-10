'use client';

import { useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { checkAndScheduleIfMissing } from '@/lib/notifications';

export function NotificationInitializer() {
  const { status } = useSession();
  const router = useRouter();

  useEffect(() => {
    // Only run when authenticated
    if (status !== 'authenticated') return;

    // Check if running on native platform
    const cap = (window as any).Capacitor;
    if (!cap || !cap.isNativePlatform || !cap.isNativePlatform()) {
      return;
    }

    let isSubscribed = true;
    let listenerHandle: any = null;

    async function initNotifications() {
      try {
        // 1. Check and schedule any missing notifications
        await checkAndScheduleIfMissing();

        // 2. Register local notification click/action listener
        const { LocalNotifications } = await import('@capacitor/local-notifications');

        listenerHandle = await LocalNotifications.addListener(
          'localNotificationActionPerformed',
          (action) => {
            const redirectUrl = action.notification.extra?.url;
            if (redirectUrl && isSubscribed) {
              router.push(redirectUrl);
            }
          }
        );
      } catch (error) {
        console.error('[NotificationInit] Error initializing notifications:', error);
      }
    }

    initNotifications();

    return () => {
      isSubscribed = false;
      if (listenerHandle) {
        listenerHandle.remove().catch(() => {});
      }
    };
  }, [status, router]);

  return null;
}
