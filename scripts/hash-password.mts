/**
 * Usage: npm run hash-password -- 'your long password'
 * Prints the value for ADMIN_PASSWORD_HASH.
 */
import { hashPassword } from "../src/lib/auth/password";

const password = process.argv[2];
if (!password || password.length < 12) {
  console.error("Give a password of at least 12 characters: npm run hash-password -- '<password>'");
  process.exit(1);
}
console.log(await hashPassword(password));
