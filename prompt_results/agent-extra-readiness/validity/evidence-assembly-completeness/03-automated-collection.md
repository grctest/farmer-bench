# Stage 3 - Automated collection

## Which sections does `collectAutomatedValidityEvidence` generate?

**source-verified** (evidence.ts:458-506):

- Auto-filled when `collectDeterministicChecks` (default true):
  - `exploits` (V6) via `collectExploitSuiteEvidence` unless supplied,
  - `dominance` (V7) via `collectDominanceEvidence()` unless supplied,
  - `coverage` (V13) via `collectCoverageEvidence()` unless supplied,
  - `security` (V9) via `capabilityEnforcementReport` with the live declared/
    exposed tool lists unless supplied.
- `architecture` only when `architectureImports` or a supplied section exists.
- Never auto-filled: V1, V2, V3, V4, V5, V8, V10, V11, V12. Those remain
  externally supplied (`--base`, `--archive`, `--calibration-evidence`,
  `--board`).

## What `collectDeterministicChecks: false` skips

All four deterministic sections. Missing sections then fail closed at the gate
(V6/V7/V9/V13), unless `--base` supplies them - and a base section is used
verbatim (`base.exploits ?? ...`). The skip is a deliberate escape hatch that
only removes collection, not the gate.

## Skips that fail closed

Every skip leaves the section absent, and every mandatory gate renders absent
evidence as `pass:false`. The only way to turn a skip into a pass is to supply
the section yourself, which is exactly the `--base` substitution risk.
