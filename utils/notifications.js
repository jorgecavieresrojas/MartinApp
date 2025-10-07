import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

export async function askNotificationPermission() {
  const { status } = await Notifications.requestPermissionsAsync();
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("default", {
      name: "General",
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
  return status === "granted";
}

export async function scheduleEventNotifications({ title, dateISO, remindDays = [1,2] }) {
  const eventTime = new Date(dateISO).getTime();
  const now = Date.now();

  for (const d of remindDays) {
    const triggerTime = eventTime - d * 24 * 60 * 60 * 1000;
    if (triggerTime > now) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: "Recordatorio",
          body: `${title} en ${d} día(s)`,
        },
        trigger: new Date(triggerTime),
      });
    }
  }
}
