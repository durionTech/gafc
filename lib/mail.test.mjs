// Run: node --test lib/mail.test.mjs   (nothing is sent: a fake sender collects the messages)
import { test } from "node:test";
import assert from "node:assert/strict";
import { parsePrayerRequest } from "./prayerRequest.ts";
import { churchEmail, escapeHtml, mailSettings, oneLine, sendPrayerEmails, visitorEmail } from "./mail.ts";

const settings = { host: "smtp.example", port: 465, user: "church@example.org", pass: "x", senderName: "Grace Church", notifyTo: "church@example.org" };
const request = { name: "Mary", email: "mary@example.com", phone: "99999", request: "Please pray for my family" };

test("a form is accepted only inside the database limits", () => {
  assert.equal(parsePrayerRequest({ name: " Mary ", request: " pray " }).value.name, "Mary");
  assert.equal(parsePrayerRequest({ name: "Mary", request: "pray", email: "" }).value.email, null);
  assert.match(parsePrayerRequest({ name: "", request: "pray" }).error, /name and prayer/);
  assert.match(parsePrayerRequest({ name: "M", request: "x".repeat(5001) }).error, /too long/);
  assert.match(parsePrayerRequest({ name: "M", request: "p", email: "not-an-email" }).error, /valid email/);
  assert.match(parsePrayerRequest({ name: "M", request: "p", email: "a b@c.com" }).error, /valid email/);
  assert.equal(parsePrayerRequest(null).ok, false);
  assert.equal(parsePrayerRequest({ name: 5, request: ["x"] }).ok, false);
});

test("text is escaped and header text has no line breaks", () => {
  assert.equal(escapeHtml(`<script>"a"&'b'</script>`), "&lt;script&gt;&quot;a&quot;&amp;&#39;b&#39;&lt;/script&gt;");
  assert.equal(oneLine("Bob\r\nBcc: evil@x.com"), "Bob Bcc: evil@x.com");
  const bad = churchEmail(settings, { ...request, name: "Bob\r\nBcc: evil@x.com" });
  assert.doesNotMatch(bad.subject, /[\r\n]/);
  assert.equal(bad.html.includes("<script"), false);
  const xss = churchEmail(settings, { ...request, request: "<img src=x onerror=alert(1)>" });
  assert.equal(xss.html.includes("<img"), false);
  assert.ok(xss.text.includes("<img src=x"), "plain text keeps the original words");
});

test("the church email carries the whole request and replies reach the visitor", () => {
  const m = churchEmail(settings, request);
  assert.equal(m.to, "church@example.org");
  assert.equal(m.replyTo, "mary@example.com");
  assert.deepEqual(m.from, { name: "Grace Church", address: "church@example.org" });
  assert.match(m.text, /Please pray for my family/);
  assert.equal(churchEmail(settings, { ...request, email: null }).replyTo, undefined);
});

test("the confirmation goes to the visitor and does not repeat their words", () => {
  const m = visitorEmail(settings, request);
  assert.equal(m.to, "mary@example.com");
  assert.equal(m.replyTo, "church@example.org");
  assert.equal(m.text.includes("Please pray"), false);
});

test("emails are sent only when allowed, and one failure does not stop the other", async () => {
  const sent = [];
  const ok = { sendMail: async (m) => void sent.push(m.to) };
  assert.deepEqual(await sendPrayerEmails(ok, settings, request, true), { church: "sent", visitor: "sent" });
  assert.deepEqual(sent, ["church@example.org", "mary@example.com"]);

  sent.length = 0;
  assert.deepEqual(await sendPrayerEmails(ok, settings, request, false), { church: "sent", visitor: "skipped" });
  assert.deepEqual(await sendPrayerEmails(ok, settings, { ...request, email: null }, true), { church: "sent", visitor: "skipped" });

  const churchDown = { sendMail: async (m) => { if (m.to === "church@example.org") throw new Error("smtp down"); } };
  assert.deepEqual(await sendPrayerEmails(churchDown, settings, request, true), { church: "failed", visitor: "sent" });
});

test("mail is skipped when the settings are missing", () => {
  assert.equal(mailSettings({}), null);
  assert.equal(mailSettings({ SMTP_HOST: "h", SMTP_USER: "u" }), null);
  const s = mailSettings({ SMTP_HOST: "h", SMTP_USER: "u@x.org", SMTP_APP_PASSWORD: "p" });
  assert.equal(s.port, 465);
  assert.equal(s.notifyTo, "u@x.org");
  assert.equal(mailSettings({ SMTP_HOST: "h", SMTP_PORT: "587", SMTP_USER: "u", SMTP_APP_PASSWORD: "p", PRAYER_NOTIFY_TO: "pastor@x.org" }).notifyTo, "pastor@x.org");
});
