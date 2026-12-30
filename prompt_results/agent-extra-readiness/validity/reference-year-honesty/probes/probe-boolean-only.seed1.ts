/** Boolean-only drift probe: run the real check-reference-year comparison block against numeric-only drift in a mirror workspace. */
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const repo = process.cwd();
const root = mkdtempSync(join(tmpdir(), 'ryh-boolean-only-'));
try {
  mkdirSync(join(root, 'scripts'), { recursive: true });
  mkdirSync(join(root, 'docs', 'reference'), { recursive: true });
  symlinkSync(join(repo, 'src'), join(root, 'src'), 'dir');
  symlinkSync(join(repo, 'node_modules'), join(root, 'node_modules'), 'dir');

  const originalArtifact = JSON.parse(
    readFileSync(join(repo, 'docs/reference/scripted-year-baseline.json'), 'utf8'),
  );
  const originalAttempts = originalArtifact.attempts;

  // Mutate the committed artifact: numeric NAV/profit/lots change, `profitable` stays honest (false).
  const mutated = structuredClone(originalArtifact);
  const attempt = mutated.attempts.find((entry: { seed: string }) => entry.seed === '1');
  if (attempt === undefined) throw new Error('seed 1 attempt missing');
  const before = { ...attempt };
  attempt.terminalNavCents = attempt.terminalNavCents + 1;
  attempt.profitCents = attempt.profitCents + 1;
  attempt.harvestedCropLots = 7;
  writeFileSync(
    join(root, 'docs', 'reference', 'scripted-year-baseline.json'),
    `${JSON.stringify(mutated, null, 2)}\n`,
  );

  // Copy the real check script, replacing the expensive driver recompute with the
  // known-good attempts (taken from the unmutated committed artifact) and stopping
  // before the long scenario/lens loops. The attempt comparison block is verbatim.
  let script = readFileSync(join(repo, 'scripts', 'check-reference-year.ts'), 'utf8');
  const expectedStart = script.indexOf('const expected =');
  const expectedEnd = script.indexOf('const EXPLAIN =');
  if (expectedStart < 0 || expectedEnd < 0) throw new Error('expected block not found');
  const literalExpected = `const expected = ${JSON.stringify({ years: originalArtifact.years, attempts: originalAttempts })};\n\n`;
  script = script.slice(0, expectedStart) + literalExpected + script.slice(expectedEnd);
  const scenarioStart = script.indexOf("if (artifact['scenarioSeed'] !== SCENARIO_SEED) {");
  if (scenarioStart < 0) throw new Error('scenario block not found');
  const earlyExit = `
if (problems.length > 0) {
  console.error('Reference year drift detected:');
  for (const problem of problems) console.error(\`  - \${problem}\`);
  process.exit(1);
}
console.log('Reference year verified (comparison-block probe).');
process.exit(0);
`;
  script = script.slice(0, scenarioStart) + earlyExit;
  writeFileSync(join(root, 'scripts', 'check-reference-year.ts'), script);
  cpSync(join(repo, 'scripts', 'reference-year-common.ts'), join(root, 'scripts', 'reference-year-common.ts'));

  const args = ['bun', join(root, 'scripts', 'check-reference-year.ts'), '--seeds', '1', '--explain'];
  const child = Bun.spawn(args, { cwd: root, stdout: 'pipe', stderr: 'pipe' });
  const exitCode = await child.exited;
  const stdout = await new Response(child.stdout).text();
  const stderr = await new Response(child.stderr).text();

  console.log(
    JSON.stringify(
      {
        probe: 'numeric drift (NAV/profit/lots) with a consistent profitable boolean',
        mutations: {
          seed: '1',
          before,
          after: {
            openingNavCents: attempt.openingNavCents,
            terminalNavCents: attempt.terminalNavCents,
            profitCents: attempt.profitCents,
            profitable: attempt.profitable,
            harvestedCropLots: attempt.harvestedCropLots,
            finalHash: attempt.finalHash,
            outcome: attempt.outcome,
          },
        },
        command: args.join(' '),
        exitCode,
        stderrLines: stderr.split('\n').filter((line) => line.length > 0),
        verdict: exitCode === 0 ? 'passed (numeric drift not caught)' : 'failed (numeric drift caught)',
      },
      null,
      2,
    ),
  );
} finally {
  rmSync(root, { recursive: true, force: true });
}
