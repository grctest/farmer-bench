# Findings and fixes

## F15-1 — Medium — `--base` can mask the live V9 boundary measurement

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/validity/evidence.ts#collectAutomatedValidityEvidence`
  (`:453-460`) ← `scripts/validity-gates.ts#runCollection` (`:647-659`)
  ← `scripts/validity-gates.ts#normalizeEvidenceBase` (`:442-461`).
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
- Re-verified: `src/farmbench/validity/evidence.ts:453-460` and
  `scripts/validity-gates.ts:647-659` are exact; the `v11`–`v13` rejection now
  lives at `scripts/validity-gates.ts:442-461` (the cited `:484-488` was
  stale). `evaluateSecurity` requires the live verifier
  (`src/farmbench/validity/gates.ts:946-948`), so a supplied `v9` can only make
  V9 stricter, never laxer. (source-verified)
- Improved fix: also reject the flat `security` key, which `normalizeEvidenceBase`
  still admits through `inputKeys` (`scripts/validity-gates.ts:437`), otherwise
  the same mask is reachable via `--base '{"security": ...}'`. The positive
  regression above already holds today through the verifier; strengthen it to
  assert that the recorded `v9` in the collection artifact is the measured
  report, not the supplied stub. Regression scenarios: a raw `security` base key
  must not replace the measured record; a base with only external V1–V5/V8
  sections must leave V9 measured.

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
- Re-verified: `src/farmbench/validity/evidence.ts:386-393` and
  `scripts/validity-gates.ts:679,688` are exact. The exit input is the composite
  `publishable = report.publishable && verifiersSatisfied && performanceParity.pass`
  (`scripts/validity-gates.ts:667-668`), not `report.publishable` alone. Scope
  note: `missing` also under-reports presence - it maps only failing gate
  results, so a mandatory section that is absent but satisfied by a verifier
  (e.g. V13 through `verifyExecutedCoverage`, `src/farmbench/validity/gates.ts:462-468,976-980`)
  is not listed while `validityEvidenceComplete` still returns false
  (`src/farmbench/validity/evidence.ts:380-382`). (source-verified)

## F15-3 (Low; corrected) — "Nine sections" doc drift and non-mandatory V10–V12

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
- Correction: the mandatory set is indeed ten ids
  (`src/farmbench/validity/gates.ts:287-298`) and the strict set is thirteen
  (`:301-315`), but the design docs no longer say "nine":
  `lat.md/validity.md:9` says "Ten gates (V1–V9, V13) ... V10–V12 are
  conditional". The drift is confined to the prompt
  (`prompts/extra-prompts/validity/15-evidence-assembly-completeness-farmer.md:23,26`).
  (source-verified)
- Improved fix: say "V10–V12 are conditional and required only by the strict
  profile" rather than "strict-profile only" - V10 is evaluated in the default
  profile whenever `v10` evidence is supplied
  (`src/farmbench/validity/gates.ts:534-536`), as are V11/V12 at `:537-551`.

## New findings (enhancement pass)

## NEW-01 - Medium - `--base` cannot supply V11/V12/V13, so a strict bundle cannot be assembled by `--collect`

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `scripts/validity-gates.ts#normalizeEvidenceBase` (`:426-461`, `:489`);
  `src/farmbench/validity/evidence.ts#normalizeEvidenceInput` (`:253-351`);
  `src/farmbench/validity/gates.ts#STRICT_RELEASE_GATE_IDS` (`:301-315`).
- Why: `sectionIds` admits only `v1`-`v10`, and `inputKeys` has no `coverage`,
  `nightly` or `disclosure`; any `v11`/`v12`/`v13` (or flat equivalent) in `--base`
  throws `unsupported key`. `runCollection` never collects V11 or V12, so a strict
  publication - which requires all thirteen ids - can never be prepared from the
  documented collection path. The library normalizer `normalizeEvidenceInput`
  does accept `v11`/`v12` and `v13` (`src/farmbench/validity/evidence.ts:324-333`),
  so the two evidence readers disagree.
- Exact fix: extend `sectionIds` with `v11`/`v12`/`v13` and map them to `nightly`,
  `disclosure` and `coverage` (or carry them through `extra`); add `coverage`,
  `nightly` and `disclosure` to `inputKeys` if the flat forms are intended.
- Positive regression: `--collect --base` with valid v11/v12/v13 produces a bundle
  that satisfies `validityEvidenceComplete` under `--profile strict`.
- Negative regression: default-profile collection without those keys is
  unchanged, and an unknown key still throws.

## NEW-02 - Low - `--base` V6 is accepted then silently discarded by `--collect`

- Severity: Low
- Evidence class: source-verified
- File/symbol: `scripts/validity-gates.ts#runCollection` (`:636-657`);
  `src/farmbench/validity/evidence.ts#collectAutomatedValidityEvidence` (`:450`).
- Why: `normalizeEvidenceBase` maps a supplied `v6` to `input.exploits`
  (`scripts/validity-gates.ts:482`), but `runCollection` always passes its
  computed `exploits` after `...base.input`, and the collector prefers
  `base.exploits ?? collectExploitSuiteEvidence()` (`src/farmbench/validity/evidence.ts:450`).
  The supplied section is never used and no warning is emitted.
- Exact fix: either reject `v6` in `normalizeEvidenceBase` (like `v11`-`v13`) or
  compose deliberately (`exploits: base.input.exploits ?? computedExploits`) and
  document that `--collect` owns V6.
- Positive regression: a base with `v6.total: 99` either appears in the artifact
  or is rejected with a clear error.
- Negative regression: a base without `v6` keeps the live-collected evidence.

## Enhancement pass summary

- F15-1: Confirmed; stale secondary line range refreshed and the fix extended to
  the flat `security` key.
- F15-2: Confirmed; scope note that `missing` can under-report absent
  verifier-satisfied sections.
- F15-3: Corrected; the "nine" drift is prompt-only and V10-V12 are conditional,
  not strict-only.
- NEW-01: added, Medium (strict bundle not assemblable through `--collect`).
- NEW-02: added, Low (base V6 silently discarded).

Counts: confirmed 2, corrected 1, invalidated 0, new 2.
