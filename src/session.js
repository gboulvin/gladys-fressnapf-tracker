// -----------------------------------------------------------------------------
// Persistent login state, kept under /data (the only writable volume of the
// container). It holds the user access token: the file is private to the
// container user, and nothing from it is ever logged.
//
// Shape: { pending?: { userId }, userId?, accessToken? }
//   - `pending`: an SMS code was sent, the code is not verified yet;
//   - `userId` + `accessToken`: the account is linked.
// -----------------------------------------------------------------------------

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

export function createSessionStore(dir = process.env.FRESSNAPF_DATA_DIR ?? '/data') {
  const file = path.join(dir, 'session.json');
  return {
    async load() {
      try {
        const parsed = JSON.parse(await readFile(file, 'utf8'));
        return parsed && typeof parsed === 'object' ? parsed : {};
      } catch {
        return {};
      }
    },
    async save(session) {
      await mkdir(dir, { recursive: true });
      await writeFile(file, JSON.stringify(session), { mode: 0o600 });
    },
  };
}
