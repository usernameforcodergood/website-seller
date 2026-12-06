import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { RateLimiter } from "@/lib/auth/rate-limit";

describe("password hashing", () => {
  it("verifies the right password and rejects others", async () => {
    const hash = await hashPassword("correct horse battery");
    expect(hash.startsWith("scrypt:")).toBe(true);
    expect(await verifyPassword("correct horse battery", hash)).toBe(true);
    expect(await verifyPassword("wrong", hash)).toBe(false);
    expect(await verifyPassword("x", "garbage")).toBe(false);
  });
});

describe("RateLimiter", () => {
  it("blocks after the limit and resets after the window", () => {
    const rl = new RateLimiter(2, 1000);
    expect(rl.take("ip", 0)).toBe(true);
    expect(rl.take("ip", 1)).toBe(true);
    expect(rl.take("ip", 2)).toBe(false);
    expect(rl.take("ip", 1001)).toBe(true);
  });
});
