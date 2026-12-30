/** Drift-check probe: run the real check-reference-year comparison block against the freshly recomputed seed-1 attempt. */
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const repo = process.cwd();
const root = mkdtempSync(join(tmpdir(), 'ryh-drift-check-'));
try {
  mkdirSync(join(root, 'scripts'), { recursive: true });
  mkdirSync(join(root, 'docs', 'reference'), { recursive: true });
  symlinkSync(join(repo, 'src'), join(root, 'src'), 'dir');
  symlinkSync(join(repo, 'node_modules'), join(root, 'node_modules'), 'dir');
  cpSync(join(repo, 'docs/reference/scripted-year-baseline.json'), join(root, 'docs', 'reference', 'scripted-year-baseline.json'));
  cpSync(join(repo, 'scripts/reference-year-common.ts'), join(root, 'scripts', 'reference-year-common.ts'));

  const recompute = JSON.parse(
    readFileSync(join(repo, 'prompt_results/agent-extra-readiness/validity/reference-year-honesty/probes/probe-recompute.seed1.out'), 'utf8'),
  );
  const freshAttempt: Record<string, unknown> = { seed: '1' };
  for (const row of recompute.comparison) freshAttempt[row.field] = row.recomputed;

  let script = readFileSync(join(repo, 'scripts/check-reference-year.ts'), 'utf8');
  const expectedStart = script.indexOf('const expected =');
  const expectedEnd = script.indexOf('const EXPLAIN =');
  if (expectedStart < 0 || expectedEnd < 0) throw new Error('expected block not found');
  const literalExpected = `const expected = ${JSON.stringify({ years: 1, attempts: [freshAttempt] })};\n\n`;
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

  const args = ['bun', join(root, 'scripts', 'check-reference-year.ts'), '--seeds', '1', '--explain'];
  const child = Bun.spawn(args, { cwd: root, stdout: 'pipe', stderr: 'pipe' });
  const exitCode = await child.exited;
  const stderr = await new Response(child.stderr).text();
  console.log(
    JSON.stringify(
      {
        probe: 'real check comparison block vs freshly recomputed seed-1 attempt',
        expectedSource: 'probes/probe-recompute.seed1.out',
        exitCode,
        stderrLines: stderr.split('\n').filter((line) => line.length > 0),
        verdict: exitCode === 0 ? 'pass' : 'drift detected (exit 1)',
      },
      null,
      2,
    ),
  );
} finally {
  rmSync(root, { recursive: true, force: true });
}
