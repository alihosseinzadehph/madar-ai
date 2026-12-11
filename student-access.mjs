const encoder = new TextEncoder();
const invalidCredentials = 'نام کاربری یا رمز عبور درست نیست.';

function fromBase64(value) {
  return Uint8Array.from(atob(value), character => character.charCodeAt(0));
}

export async function unlockCourse(catalog, username, password) {
  if (catalog?.version !== 1 || catalog.kdf !== 'PBKDF2-SHA256' || catalog.iterations !== 600000 || !catalog.accounts) {
    throw new Error('نسخهٔ دسترسی جلسات معتبر نیست؛ صفحه را تازه کنید.');
  }
  if (!Object.hasOwn(catalog.accounts, username)) throw new Error(invalidCredentials);
  const record = catalog.accounts[username];
  const material = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: fromBase64(record.salt), iterations: catalog.iterations }, material, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  let bytes;
  try {
    bytes = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromBase64(record.iv), additionalData: encoder.encode(`madar-course-v1:${username}`), tagLength: 128 }, key, fromBase64(record.ciphertext));
  } catch { throw new Error(invalidCredentials); }
  const result = JSON.parse(new TextDecoder().decode(bytes));
  if (result.username !== username || !Array.isArray(result.lessons) || result.lessons.length !== 6) throw new Error('اطلاعات جلسات معتبر نیست.');
  for (const lesson of result.lessons) {
    if (typeof lesson.title !== 'string' || typeof lesson.day !== 'string' || new URL(lesson.url).protocol !== 'https:') throw new Error('اطلاعات جلسه معتبر نیست.');
  }
  return result;
}
