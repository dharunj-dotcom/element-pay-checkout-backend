const crypto = require('crypto');

const ALGORITHM = 'aes-256-cbc';
const KEY_LENGTH = 32;
const IV_LENGTH = 16;

function getKey() {
  const secret = process.env.ELEMENT_PAY_ENCRYPTION_STRING || 'default-secret-key-change-in-prod';
  return crypto.scryptSync(secret, 'salt', KEY_LENGTH);
}

function encrypt(text) {
  const iv = crypto.randomBytes(IV_LENGTH);
  const key = getKey();
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  let encrypted = cipher.update(text, 'utf8', 'base64url');
  encrypted += cipher.final('base64url');
  return iv.toString('base64url') + ':' + encrypted;
}

function decrypt(encryptedText) {
  try {
    const [ivHex, encrypted] = encryptedText.split(':');
    if (!ivHex || !encrypted) return null;
    const iv = Buffer.from(ivHex, 'base64url');
    const key = getKey();
    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
    let decrypted = decipher.update(encrypted, 'base64url', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  } catch (e) {
    console.error('[Encryption] Decrypt failed:', e.message);
    return null;
  }
}

module.exports = { encrypt, decrypt };

