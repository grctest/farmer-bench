# Findings and fixes

## F15-1 — Medium — `--base` can mask the live V9 boundary measurement

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/validity/evidence.ts#collectAutomatedValidityEvidence`
  (`:453-460`) ← `scripts/validity-gates.ts#runCollection` (`:647-659`)
  ← `scripts/validity-gates.ts#normalizeEvidenceBase` (`:484-488`).
- Why: `security: base.security ?? capabilityEnforcementReport(...)` means an
  externally supplied `v9` section suppresses the measured tool boundary.
  `evaluateSecurity` still requires a verifier recomputation, but the evidence
  text and the collected record then come from the supplied stub, not the live
  registry.
- Exact fix: keep the measured `security` for the deterministic V9 section and
  merge any supplied `v9` only as a cross-check field (or reject a supplied
  `v9` in `normalizeEvidenceBase`, as `v11`–`v13` already are).
- Positive regression: `--base` with a forged `v9.declaredToolsOnly:true`
  while the registry is broken must still fail V9.
- Negative regression: a base without `v9` collects the measured record
  unchanged.

## F15-2 — Low — `missingEvidenceSections` is not the blocking input

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/validity/evidence.ts#missingEvidenceSections`
  (`:386-393`) ← `scripts/validity-gates.ts#runCollection` (`:679,688`).
- Why: the exit code uses `publishable`, and `missing` is only printed. The two
  agree today because a missing mandatory gate makes the report unpublishable,
  but the coupling is implicit.
- Exact fix: compute `missing` before exit and return nonzero when it is
  non-empty, in addition to `publishable`.
- Positive regression: a bundle missing one mandatory section exits nonzero
  even if the report were (hypothetically) computed publishable.
- Negative regression: a complete bundle still exits zero.

## F15-3 — Low — "Nine sections" doc drift and non-mandatory V10–V12

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/validity/gates.ts#MANDATORY_GATE_IDS`.
- Why: the mandatory set is ten ids (V1–V9, V13), and V10/V11/V12 can be absent
  from a "complete" default bundle. The prompt/docs phrase it as nine.
- Exact fix: correct the doc wording and state explicitly that V10–V12 are
  strict-profile only.
- Positive regression: a bundle omitting `nightly` is complete in default but
  incomplete under strict.
- Negative regression: strict bundle with all 13 passes.
