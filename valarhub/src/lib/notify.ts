import { prisma } from "./prisma";
import { NOTIFY_CHANNEL } from "./config";

// Notification sender. In dev this logs to the NotificationLog table.
// Swap in a WhatsApp Business API / SMS provider by implementing send() here.
export async function logNotification(
  channel: string,
  toAddr: string,
  template: string,
  body: string,
) {
  await prisma.notificationLog.create({
    data: { channel, toAddr, template, body },
  });

  if (NOTIFY_CHANNEL !== "log") {
    // Production: call the real provider (WhatsApp Cloud API, MSG91, Twilio…).
    // await realProvider.send({ channel, to: toAddr, body });
  }
}
