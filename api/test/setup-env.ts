import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { parseEnv } from 'util';

// Jest gives every test file its own copy of process.env. process.loadEnvFile()
// writes to the real one, so the app under test never saw api/.env and failed
// with "JwtStrategy requires a secret or key". This copies api/.env into the
// test's copy instead. Variables already set (e.g. in CI) are left alone.
const file = join(__dirname, '..', '.env');

if (existsSync(file)) {
  const values = parseEnv(readFileSync(file, 'utf8'));
  for (const [name, value] of Object.entries(values)) {
    process.env[name] ??= value;
  }
}
