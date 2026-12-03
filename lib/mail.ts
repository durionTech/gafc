import nodemailer from "nodemailer";
import type Mail from "nodemailer/lib/mailer";
import type { PrayerRequest } from "./prayerRequest";

export const churchName = "Grace Apostolic Faith Church";

export type MailSettings = {
  host: string;
  port: number;
  user: string;
  pass: string;
  senderName: string;
  notifyTo: string;
};

type Sender = { sendMail: (mail: Mail.Options) => Promise<unknown> };

export const escapeHtml = (text: string) =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

/** Text for a header line: no line breaks (they could add headers), and not too long. */
export const oneLine = (text: string, max = 80) =>
  text.replace(/[\r\n]+/g, " ").trim().slice(0, max);

/** The Gmail settings from the environment, or null when mail is not set up. */
export function mailSettings(env: Record<string, string | undefined> = process.env): MailSettings | null {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_APP_PASSWORD } = env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_APP_PASSWORD) return null;

  return {
    host: SMTP_HOST,
    port: Number(SMTP_PORT) || 465,
    user: SMTP_USER,
    pass: SMTP_APP_PASSWORD,
    senderName: env.SMTP_SENDER_NAME || churchName,
    notifyTo: env.PRAYER_NOTIFY_TO || SMTP_USER,
  };
}

export function createTransport(settings: MailSettings) {
  return nodemailer.createTransport({
    host: settings.host,
    port: settings.port,
    secure: settings.port === 465,
    auth: { user: settings.user, pass: settings.pass },
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 10000,
  });
}

// Gmail only sends as the signed-in account, so "from" is always the Gmail address.
const from = (s: MailSettings) => ({ name: oneLine(s.senderName), address: s.user });

/** The email the church receives: everything the visitor wrote; replying reaches the visitor. */
export function churchEmail(s: MailSettings, r: PrayerRequest): Mail.Options {
  const phone = r.phone ?? "not given";
  const email = r.email ?? "not given";

  return {
    from: from(s),
    to: s.notifyTo,
    replyTo: r.email ?? undefined,
    subject: `New prayer request from ${oneLine(r.name, 60)}`,
    text: [`Name: ${r.name}`, `Phone: ${phone}`, `Email: ${email}`, "", "Prayer request:", r.request].join("\n"),
    html: [
      `<p><strong>Name:</strong> ${escapeHtml(r.name)}<br>`,
      `<strong>Phone:</strong> ${escapeHtml(phone)}<br>`,
      `<strong>Email:</strong> ${escapeHtml(email)}</p>`,
      `<p><strong>Prayer request:</strong></p>`,
      `<p style="white-space:pre-wrap">${escapeHtml(r.request)}</p>`,
    ].join(""),
  };
}

/** The confirmation the visitor receives; it does not repeat their request. */
export function visitorEmail(s: MailSettings, r: PrayerRequest): Mail.Options {
  const name = oneLine(r.name, 60);

  return {
    from: from(s),
    to: r.email ?? undefined,
    replyTo: s.notifyTo,
    subject: "We received your prayer request",
    text: [
      `Dear ${name},`,
      "",
      `Grace and peace. Thank you for sharing your prayer request with ${churchName}. Our church family will pray with you.`,
      "",
      "If you did not send this request, you can ignore this email.",
      "",
      churchName,
    ].join("\n"),
    html: [
      `<p>Dear ${escapeHtml(name)},</p>`,
      `<p>Grace and peace. Thank you for sharing your prayer request with ${churchName}. Our church family will pray with you.</p>`,
      `<p style="color:#666">If you did not send this request, you can ignore this email.</p>`,
      `<p>${churchName}</p>`,
    ].join(""),
  };
}

/** Sends the church email, and the visitor's confirmation when allowed. One failing does not stop the other. */
export async function sendPrayerEmails(
  sender: Sender,
  settings: MailSettings,
  request: PrayerRequest,
  confirm: boolean
) {
  const wantsConfirmation = Boolean(request.email) && confirm;
  const [church, visitor] = await Promise.allSettled([
    sender.sendMail(churchEmail(settings, request)),
    wantsConfirmation ? sender.sendMail(visitorEmail(settings, request)) : Promise.resolve(),
  ]);

  return {
    church: church.status === "fulfilled" ? "sent" : "failed",
    visitor: !wantsConfirmation ? "skipped" : visitor.status === "fulfilled" ? "sent" : "failed",
  } as const;
}
