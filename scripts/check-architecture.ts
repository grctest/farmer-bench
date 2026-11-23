/**
 * Architecture boundary check: forbids engine imports of outer layers.
 *
 * The engine must stay dependency-free of tools, providers, runner
 * observation, and persistence code so simulation stays deterministic and
 * importable without agent I/O. Fails the check on the first forbidden
 * specifier found; passes silently otherwise.
 */
const engineFiles = new Bun.Glob('src/farmbench/engine/**/*.ts');
let checkedFiles = 0;

const BACKUP_ARTIFACT_GLOB = /(?:\.new|\.bak|\.orig|\.save|\.tmp|~)$/;
const KNOWN_STALE_COPIES = new Set(['src/farmbench/engine/agronomy.ts.new']);
const backupArtifacts = new Bun.Glob('src/**/*');
for await (const path of backupArtifacts.scan({ cwd: '.' })) {
  if (!BACKUP_ARTIFACT_GLOB.test(path)) continue;
  if (KNOWN_STALE_COPIES.has(path)) continue;
  throw new Error(`Backup or unfinished source artifact committed: ${path}`);
}

for await (const path of engineFiles.scan({ cwd: '.' })) {
  checkedFiles += 1;
  const source = await Bun.file(path).text();
  const imports = source.matchAll(
    /(?:from\s*|import\s*\()\s*['"]([^'"]+)['"]/g,
  );

  for (const match of imports) {
    const specifier = match[1];
    if (
      specifier === undefined ||
      specifier.startsWith('node:') ||
      specifier.startsWith('bun:') ||
      /(?:^|\/)(?:tools|providers|runner|observe|persistence)(?:\/|$)/.test(
        specifier,
      )
    ) {
      throw new Error(
        `Forbidden engine dependency in ${path}: ${specifier ?? 'unknown import'}`,
      );
    }
  }
}

if (checkedFiles === 0) {
  throw new Error('Architecture check found no engine files');
}

console.log(`Architecture boundaries passed (${checkedFiles} engine file(s)).`);

export {};
