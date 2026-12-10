/**
 * Capacitor Local Notifications utility for scheduling blood sugar checkup reminders.
 */

// Fixed notification IDs for the 3, 6, 9, and 12 month reminders
export const REMINDER_IDS = [3000, 6000, 9000, 12000];
export const THANK_YOU_ID = 2000;

/**
 * Check if running on a native Capacitor platform (Android/iOS).
 */
function isNative(): boolean {
  try {
    if (typeof window === 'undefined') return false;
    const cap = (window as any).Capacitor;
    return cap && cap.isNativePlatform && cap.isNativePlatform();
  } catch {
    return false;
  }
}

/**
 * Request notification permissions and schedule the 3, 6, 9, and 12 month checkup reminders.
 */
export async function scheduleThreeMonthReminders() {
  if (!isNative()) return false;

  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications');

    // Check and request permissions
    const permStatus = await LocalNotifications.checkPermissions();
    if (permStatus.display !== 'granted') {
      const requestResult = await LocalNotifications.requestPermissions();
      if (requestResult.display !== 'granted') {
        console.warn('[Notifications] Permission denied by user.');
        return false;
      }
    }

    // Cancel existing reminders to avoid duplicates
    try {
      await LocalNotifications.cancel({
        notifications: REMINDER_IDS.map(id => ({ id }))
      });
    } catch (cancelErr) {
      // Ignore cancel errors (notifications may not exist yet)
    }

    // Calculate target dates (3, 6, 9, and 12 months from now)
    const now = new Date();
    const notifications = [
      { months: 3, id: 3000 },
      { months: 6, id: 6000 },
      { months: 9, id: 9000 },
      { months: 12, id: 12000 }
    ].map(item => {
      const triggerDate = new Date(now.getTime());
      triggerDate.setMonth(triggerDate.getMonth() + item.months);
      triggerDate.setHours(10, 0, 0, 0);

      return {
        id: item.id,
        title: 'Blood Sugar Test & Questionnaire Reminder',
        body: 'It is time for your 3-month checkup. Please take a blood sugar test and complete the questionnaire in the app to identify barriers to your control.',
        schedule: {
          at: triggerDate,
          allowWhileIdle: true
        },
        extra: {
          url: '/questionnaire'
        }
      };
    });

    // Schedule the notifications
    await LocalNotifications.schedule({ notifications });
    console.log('[Notifications] Successfully scheduled 3, 6, 9, and 12 month reminders.');
    return true;
  } catch (error) {
    console.error('[Notifications] Error scheduling notifications:', error);
    return false;
  }
}

/**
 * Check if the reminders are already scheduled.
 * If any of the IDs are missing, refresh the schedule.
 */
export async function checkAndScheduleIfMissing() {
  if (!isNative()) return false;

  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications');

    const pending = await LocalNotifications.getPending();
    const pendingIds = pending.notifications.map(n => n.id);

    const allPresent = REMINDER_IDS.every(id => pendingIds.includes(id));
    if (!allPresent) {
      console.log('[Notifications] Missing scheduled reminders. Re-scheduling...');
      return await scheduleThreeMonthReminders();
    }

    console.log('[Notifications] All reminders are already scheduled.');
    return true;
  } catch (error) {
    console.error('[Notifications] Error checking pending notifications:', error);
    return false;
  }
}

/**
 * Send an immediate thank-you notification after questionnaire completion.
 */
export async function sendThankYouNotification() {
  if (!isNative()) return false;

  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications');

    let permStatus = await LocalNotifications.checkPermissions();
    if (permStatus.display !== 'granted') {
      const reqResult = await LocalNotifications.requestPermissions();
      if (reqResult.display !== 'granted') return false;
    }

    const triggerDate = new Date(Date.now() + 5000);

    await LocalNotifications.schedule({
      notifications: [
        {
          id: THANK_YOU_ID,
          title: 'Questionnaire Completed! ✅',
          body: 'Thank you! Your report is ready in Dashboard under Previous Reports.',
          schedule: {
            at: triggerDate,
            allowWhileIdle: true
          },
          extra: {
            url: '/dashboard'
          }
        }
      ]
    });

    console.log('[Notifications] Sent thank-you notification.');
    return true;
  } catch (error) {
    console.error('[Notifications] Error sending thank-you notification:', error);
    return false;
  }
}
