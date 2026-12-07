import { describe, expect, it } from "vitest";
import { addressOf, isValidEmail, sendBlocker } from "@/lib/email/rules";

const ok = {
  email: "shop@example.gr",
  doNotContact: false,
  sentAt: null,
  message: { subject: "Γεια σας", body: "Κείμενο" },
  sentLast24h: 0,
  dailyLimit: 20,
};

describe("sendBlocker", () => {
  it("allows a ready lead", () => {
    expect(sendBlocker(ok)).toBeNull();
  });
  it("blocks do-not-contact before anything else", () => {
    expect(sendBlocker({ ...ok, doNotContact: true, email: null })).toBe("do_not_contact");
  });
  it("blocks missing or bad addresses", () => {
    expect(sendBlocker({ ...ok, email: null })).toBe("no_email");
    expect(sendBlocker({ ...ok, email: "not-an-email" })).toBe("no_email");
  });
  it("blocks re-sending", () => {
    expect(sendBlocker({ ...ok, sentAt: new Date() })).toBe("already_sent");
  });
  it("needs a message and a subject", () => {
    expect(sendBlocker({ ...ok, message: null })).toBe("no_message");
    expect(sendBlocker({ ...ok, message: { subject: " ", body: "x" } })).toBe("no_subject");
  });
  it("enforces the daily limit", () => {
    expect(sendBlocker({ ...ok, sentLast24h: 19 })).toBeNull();
    expect(sendBlocker({ ...ok, sentLast24h: 20 })).toBe("daily_limit");
  });
});

describe("email helpers", () => {
  it("validates addresses", () => {
    expect(isValidEmail("a@b.gr")).toBe(true);
    expect(isValidEmail("a b@c.gr")).toBe(false);
    expect(isValidEmail("evil@x.gr\nBcc: y@z.gr")).toBe(false);
  });
  it("extracts the address from a display name", () => {
    expect(addressOf("Νίκος <nikos@example.gr>")).toBe("nikos@example.gr");
    expect(addressOf("nikos@example.gr")).toBe("nikos@example.gr");
  });
});
