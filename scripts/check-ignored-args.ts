/**
 * Ignored-argument policy gate: every declared tool argument must be
 * classified as honoured, echoed in the result, or unsupported.
 *
 * The boundary policy lives in `src/farmbench/runner/tool-validation.ts`
 * (`unsupportedToolArgs`). This script prints the same report the policy
 * enforces and fails when a tool declares an argument that no branch
 * classifies - the silent-ignore backlog. Pass `--report` to print the
 * per-tool classification without failing.
 */
import { ignoredArgPolicyReport } from '../src/farmbench/runner/tool-validation.ts';

const reportOnly = process.argv.includes('--report');
let offenders = 0;
for (const row of ignoredArgPolicyReport()) {
  const unclassified = row.unclassifiedArgs;
  if (unclassified.length === 0 && row.unsupportedArgs.length === 0) continue;
  if (row.unsupportedArgs.length > 0) {
    console.log(
      `${row.tool} [${row.surface}] unsupported (rejected): ${row.unsupportedArgs.join(', ')}`,
    );
  }
  if (unclassified.length > 0) {
    offenders += 1;
    console.error(
      `${row.tool} [${row.surface}] silently ignored: ${unclassified.join(', ')}`,
    );
  }
}
if (offenders > 0) {
  console.error(
    `${offenders} tool(s) declare arguments that are neither honoured nor echoed; ` +
      'audit them in src/farmbench/tools/input-schema-fallbacks.ts#AUDITED_TOOL_ARG_KEYS',
  );
  if (!reportOnly) process.exitCode = 1;
} else {
  console.log('No silently ignored declared tool arguments');
}
