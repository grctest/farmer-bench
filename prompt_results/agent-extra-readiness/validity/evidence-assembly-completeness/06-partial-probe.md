# Stage 6 - Partial probe

## Probe

Run `validity:gates --collect` with a base file that omits V1-V5/V8, then try to
publish.

## Observed (source-verified trace)

1. `runCollection` normalizes the base (592-608), collects V6/V7/V9/V13 live,
   and builds evidence (664-676).
2. `validityReleaseReport` renders V1-V5/V8 as `missing()` → `publishable:false`
   (gates.ts:502-559).
3. `publishable = report.publishable && ...` is false; the script exits 1
   (684-685, 705-706).
4. `farmbench publish --evidence dist/validity-evidence.json` would likewise
   fail V1-V5/V8 and exit 2.

So a partial bundle is blocked at the collection step.

## The `--base` caveat

`normalizeEvidenceBase` (validity-gates.ts:433-507) maps supplied v1-v10
sections into the collection input, and `collectAutomatedValidityEvidence`
prefers them over live collection for V6/V7/V9/V13
(`base.exploits ?? collect...`). An externally supplied V7 dominance section
therefore substitutes for the live sweep - but `evaluateDominance` recomputes
via `verifyDominance` and requires exact equality (gates.ts:956-974), so the
substitution cannot publish a false sweep. V5 has no such verifier, so a
supplied V5 is accepted on its numbers.

## Also

`--base` accepts only v1-v10: a base file with v11/v12 fails with
"unsupported key in --base evidence" (470-477), even though
`normalizeEvidenceInput` accepts them elsewhere.
