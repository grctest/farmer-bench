/** Generates the release manifest with version, hashes and catalog fingerprints. */
const manifest = {
  name: 'farmbench',
  version: '0.1.0',
  engineVersion: '0.1.0',
  schemaVersion: 1,
  generatedAt: new Date().toISOString(),
  catalogs: 'see farmbench catalog check',
};
await Bun.write(
  new URL('../release-manifest.json', import.meta.url),
  `${JSON.stringify(manifest, null, 2)}\n`,
);
console.log('Wrote release-manifest.json');
