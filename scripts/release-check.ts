const failures: string[] = [];

/** Verifies release consistency without publishing anything. */
async function releaseCheck(): Promise<void> {
  const packageJson = (await Bun.file('package.json').json()) as {
    version?: unknown;
  };
  const manifest = (await Bun.file('release-manifest.json').json()) as {
    version?: unknown;
    engineVersion?: unknown;
    schemaVersion?: unknown;
    generatedAt?: unknown;
  };
  if (
    typeof packageJson.version !== 'string' ||
    packageJson.version.length === 0
  ) {
    failures.push('package.json has no version');
  }
  if (manifest.version !== packageJson.version) {
    failures.push(
      `release-manifest.json version ${String(manifest.version)} does not match package.json ${String(packageJson.version)}`,
    );
  }
  if (manifest.engineVersion !== packageJson.version) {
    failures.push(
      'release-manifest.json engineVersion does not match package.json',
    );
  }
  if (manifest.schemaVersion !== 1) {
    failures.push('release-manifest.json schemaVersion must be 1');
  }
  if (
    typeof manifest.generatedAt !== 'string' ||
    Number.isNaN(Date.parse(manifest.generatedAt))
  ) {
    failures.push('release-manifest.json generatedAt is not a valid date');
  }
  const changelog = await Bun.file('CHANGELOG.md').text();
  if (!/^## Unreleased/m.test(changelog)) {
    failures.push('CHANGELOG.md has no Unreleased section');
  }
  if (!/comparability:/i.test(changelog)) {
    failures.push('CHANGELOG.md has no comparability note');
  }
}

await releaseCheck();
if (failures.length > 0) {
  for (const failure of failures) {
    console.error(failure);
  }
  throw new Error(`Release check found ${failures.length} failure(s)`);
}

console.log('Release check passed.');

export {};
