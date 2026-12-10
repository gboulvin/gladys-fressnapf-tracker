import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createSessionStore } from '../src/session.js';

test('the session round-trips on disk, privately', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'fressnapf-'));
  const store = createSessionStore(path.join(dir, 'data'));
  assert.deepEqual(await store.load(), {}, 'nothing stored yet');
  await store.save({ userId: 1, accessToken: 'abc' });
  assert.deepEqual(await store.load(), { userId: 1, accessToken: 'abc' });
  const { mode } = await stat(path.join(dir, 'data', 'session.json'));
  assert.equal(mode & 0o077, 0, 'not readable by others');
});
