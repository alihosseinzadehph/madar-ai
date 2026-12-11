import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCatalog } from './build-student-access.mjs';
import { unlockCourse } from '../student-access.mjs';

test('static catalog opens with matching credentials and rejects wrong, missing or tampered access', async () => {
  const password = 'Test-only-static-course-credential';
  const lessons = Array.from({ length: 6 }, (_, index) => ({ title: `Lesson ${index + 1}`, day: 'Day', url: `https://example.com/recording-${index}.mp4` }));
  const catalog = await buildCatalog([{ username: 'student1' }, { username: 'student50' }, { username: 'student2', disabled: true }], lessons, password);
  assert.deepEqual(Object.keys(catalog.accounts), ['student1', 'student50']);
  assert.notEqual(catalog.accounts.student1.salt, catalog.accounts.student50.salt);
  assert.equal(JSON.stringify(catalog).includes(password), false);
  assert.equal(JSON.stringify(catalog).includes('recording-'), false);
  for (const username of ['student1', 'student50']) assert.deepEqual((await unlockCourse(catalog, username, password)).lessons, lessons);
  await assert.rejects(unlockCourse(catalog, 'student1', 'wrong-password'), /رمز عبور/);
  await assert.rejects(unlockCourse(catalog, 'student51', password), /رمز عبور/);
  await assert.rejects(unlockCourse(catalog, 'student2', password), /رمز عبور/);
  const modified = structuredClone(catalog);
  const ciphertext = Buffer.from(modified.accounts.student1.ciphertext, 'base64');
  ciphertext[0] ^= 1;
  modified.accounts.student1.ciphertext = ciphertext.toString('base64');
  await assert.rejects(unlockCourse(modified, 'student1', password), /رمز عبور/);
  const swapped = structuredClone(catalog);
  swapped.accounts.student50 = catalog.accounts.student1;
  await assert.rejects(unlockCourse(swapped, 'student50', password), /رمز عبور/);
});
