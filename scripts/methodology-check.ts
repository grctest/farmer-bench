/** Executes the published methodology formula checks used by external readers. */
import { runMethodologyChecks } from '../src/farmbench/validity/methodology.ts';

const result = runMethodologyChecks();
for (const check of result.results) {
  console.log(`${check.pass ? 'PASS' : 'FAIL'} ${check.id}: ${check.detail}`);
}
console.log(
  JSON.stringify(
    {
      kind: 'methodology_check',
      schemaVersion: 1,
      pass: result.pass,
      checks: result.results.length,
    },
    null,
    2,
  ),
);
if (!result.pass) process.exitCode = 1;
