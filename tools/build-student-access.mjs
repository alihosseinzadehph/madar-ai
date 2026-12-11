import { pbkdf2, randomBytes, createCipheriv } from 'node:crypto';
import { promisify } from 'node:util';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const derive = promisify(pbkdf2);

export async function buildCatalog(users, lessons, password) {
  if (!password || password.length < 16) throw new Error('A course password of at least 16 characters is required');
  if (!Array.isArray(lessons) || lessons.length !== 6) throw new Error('Exactly six lessons are required');
  const catalog = { version: 1, kdf: 'PBKDF2-SHA256', iterations: 600000, accounts: {} };
  for (const user of users) {
    if (user.disabled) continue;
    if (!/^student([1-9]|[1-4][0-9]|50)$/.test(user.username)) throw new Error('Invalid student username');
    const salt = randomBytes(16);
    const iv = randomBytes(12);
    const key = await derive(password, salt, catalog.iterations, 32, 'sha256');
    const cipher = createCipheriv('aes-256-gcm', key, iv);
    cipher.setAAD(Buffer.from(`madar-course-v1:${user.username}`, 'utf8'));
    const plaintext = Buffer.from(JSON.stringify({ username: user.username, lessons }), 'utf8');
    const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final(), cipher.getAuthTag()]);
    key.fill(0);
    catalog.accounts[user.username] = { salt: salt.toString('base64'), iv: iv.toString('base64'), ciphertext: ciphertext.toString('base64') };
  }
  return catalog;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const input = process.argv[2];
  const destination = process.argv[3];
  if (!input || !destination) throw new Error('Usage: node tools/build-student-access.mjs PRIVATE_DATA OUTPUT_JSON');
  const data = JSON.parse((await readFile(input, 'utf8')).replace(/^\uFEFF/, ''));
  const catalog = await buildCatalog(data.users, data.lessons, process.env.MADAR_COURSE_PASSWORD);
  await writeFile(destination, JSON.stringify(catalog) + '\n', 'utf8');
  console.log(`Encrypted access file generated for ${Object.keys(catalog.accounts).length} students; no plaintext credentials or recording URLs included.`);
}
