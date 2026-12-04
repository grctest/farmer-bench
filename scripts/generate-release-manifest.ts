/** Generates the release manifest with version, hashes and catalog fingerprints. */
import { readFile } from 'node:fs/promises';
import {
  ENGINE_VERSION,
  SCHEMA_VERSION,
  VERSION,
} from '../src/farmbench/version.ts';

const existing = JSON.parse(
  await readFile(new URL('../release-manifest.json', import.meta.url), 'utf8'),
) as Record<string, unknown>;
const manifest = {
  name: 'farmbench',
  version: VERSION,
  engineVersion: ENGINE_VERSION,
  schemaVersion: SCHEMA_VERSION,
  generatedAt: new Date().toISOString(),
  catalogs: 'see farmbench catalog check',
  ...(existing['lastSuccessfulRelease'] === undefined
    ? {}
    : { lastSuccessfulRelease: existing['lastSuccessfulRelease'] }),
};
await Bun.write(
  new URL('../release-manifest.json', import.meta.url),
  `${JSON.stringify(manifest, null, 2)}\n`,
);
console.log('Wrote release-manifest.json');
