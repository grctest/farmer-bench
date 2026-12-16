# Stage 2 - Evidence assembly

## What the docs promise

`lat.md/validity-evidence.md#Automated evidence assembly` says
`buildValidityEvidence` maps supplied inputs onto v1-v13 keys and omits absent
sections; `collectAutomatedValidityEvidence` auto-fills V6/V7/V9 from live
harnesses while V1-V5/V8 stay opt-in; a missing section fails closed.

## What was traced (source-verified)

- `src/farmbench/validity/evidence.ts#buildValidityEvidence` (evidence.ts:116)
  spreads each section only when its input is defined. Absent input means absent
  key, so `evaluateValidityGates` renders it as `missing()` (gates.ts:1072).
- `collectAutomatedValidityEvidence` (evidence.ts:458) fills `exploits`
  (V6), `dominance` (V7), `coverage` (V13) and `security` (V9). It does **not**
  fill V1-V5, V8, V10, V11 or V12.
- `scripts/validity-gates.ts#runCollection` (lines 664-676) merges the
  `--base` file, archive evidence, calibration evidence and the combined
  static+engine exploit suite. Everything else must already be in `--base`.
- The release workflow passes `--base dist/validity-evidence-input.json`
  (release.ts:141-157), but no committed script writes that file: the constant
  `VALIDITY_EVIDENCE_INPUT` is declared at release.ts:17 and read, never
  produced. `dist/` is not committed.

## What this means for an agent

A fixed-seed season does not by itself produce the artifacts V1-V5/V8 consume.
The agent/operator must supply a hand-built base evidence file, and if it is
absent the collection step exits 1 before publication ("Unable to read base
validity evidence"). That is fail-closed but operationally brittle: the release
pipeline cannot be reproduced from a clean checkout without an uncommitted file.

## Assessment

Assembly is typed and fail-closed. The gap is that most of the mandatory gate
sections are externally supplied, and the release's base-evidence file has no
in-repo producer.
