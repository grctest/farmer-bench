# Findings and fixes - reference-year honesty

Audit lens: reference-year artifacts are recomputed from committed seeds (`finalHash`, outcome, NAV,
profit, harvested-lot counts) and drift-checked, with no profitability floor. Evidence is static
(reads, greps, caller traces); no tests, benchmarks or season simulations were run.

Counts: **Critical 0, High 2, Medium 7, Low 4.**

---

## High

### RYH-01 - V5 "reference policy" evidence is a caller assertion with no recomputation

- Where: `src/farmbench/validity/gates.ts#ReferencePolicyEvidence` (lines 175-179) and
  `#evaluateReference` (lines 933-946).
- Live-caller chain: `ReferencePolicyEvidence` -> `evaluateValidityGates` V5 branch
  (`gates.ts` lines 538-541) -> `validityReleaseReport` (line 609) ->
  `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` (line 91) ->
  `src/farmbench/cli.ts` (`publish`/`validity` routes). The only writer of the V5 object is
  `scripts/validity-gates.ts#normalizeEvidenceBase` (lines 451, 499) reading the operator's
  `--base` JSON; there is no `verifyReference` hook in `ValidityVerifiers`
  (`gates.ts` lines 140-162) and no V5 producer in
  `src/farmbench/validity/production-verifiers.ts`.
- Evidence: `evaluateReference` passes on `{ticks: 1460, navCents: <any finite>, viable: true}`.
  The literal `{ ticks: 1460, navCents: 21_840_453, viable: true }` is used as valid evidence in
  `tests/unit/validity/release-verifiers.test.ts` line 70 and
  `tests/unit/validity/mandatory-gates-fail-closed.test.ts` line 154, while the committed attempt
  NAVs are `12,064,668 / 7,602,436 / 18,512,657` (`docs/reference/scripted-year-baseline.json`
  lines 14-47). V5 cannot tell the difference, and `scripts/check-reference-year.ts` is never
  consulted.
- Effect: a release can satisfy V5 with an arbitrary NAV and an asserted `viable`, even though the
  committed reference year is a large loss.
- Fix: add `verifyReference?: () => ReferencePolicyEvidence | null` to `ValidityVerifiers`; build
  it in `createProductionVerifiers` from a validated artifact read plus
  `scripts/reference-year-common.ts#computeReferenceAttempts`, deriving `viable` from the
  committed outcomes and `navCents`/`ticks` from the recomputed attempts; fail V5 closed when the
  verifier is absent (`evaluateReference(reference, verifyReference)` mirroring `evaluateExploits`).

### RYH-02 - Full `reference:check` always fails on a README profit line that does not exist

- Where: `scripts/check-reference-year.ts` `proseSources` (lines 240-257) and exit block
  (lines 374-381).
- Live-caller chain: `package.json` `check` (line 15) -> `bun run reference:check` ->
  `scripts/check-reference-year.ts` main; and `scripts/release.ts#RELEASE_COMMANDS`
  `reference-check` (line 184) -> `runReleaseWorkflow` (lines 291-302).
- Evidence: the expected substring is
  `seeds 1–3: −23,045,970 / −27,508,202 / −16,597,981 cents`; root `README.md` contains no profit
  figure at all (grep-verified), while `lat.md/validity-evidence.md` does contain the matching
  `... cents profit` phrase. Full mode always pushes
  `README.md profit figures drift from the committed artifact`.
- Effect: the drift check is a constant red regardless of simulation state, so it cannot
  distinguish real drift; the aggregate `check` and the release workflow are blocked.
- Fix: restore the published profit line in `README.md`, or remove the README tuple from
  `proseSources` and keep only the `lat.md/validity-evidence.md` assertion.

---

## Medium

### RYH-03 - Reference drift is not part of validity evidence, and publish evidence is emitted before it runs

- Where: `scripts/release.ts#RELEASE_COMMANDS` (lines 140-190) and `#writeReleaseJson`
  (lines 452-527); `scripts/validity-gates.ts#runCollection` (lines 588-708).
- Live-caller chain: `runReleaseWorkflow` -> validity-gates (`--collect`) -> validity-publish ->
  nightly-gate -> reference-check -> `writeReleaseJson` -> `dist/release.json`.
- Evidence: `runCollection` has no reference input and decides `publishable` from
  `validityReleaseReport` plus verifiers plus performance parity (lines 684-687).
  `writeReleaseJson` writes `validity.publishable` from the already-written collection artifact even
  when `result.ok` is false (`blockedBy: "reference-check"`) (lines 461-468).
- Effect: a downstream consumer of `dist/release.json` sees `validity.publishable: true` beside a
  failed reference check; the reference verdict is a command exit code, not a gate status.
- Fix: make reference drift a V5 input (RYH-01) so `validity-gates` itself fails, and move
  `reference-check` before `validity-gates` (or drop its duplicate role) so a publishable collection
  cannot precede the drift verdict.

### RYH-04 - The artifact is parsed but not schema-validated; metadata is never checked

- Where: `scripts/reference-year-common.ts#readReferenceArtifact` (lines 62-67).
- Live-caller chain: `scripts/check-reference-year.ts` line 115 (only caller); parallel reader
  `src/_elysia/app/src/lens-evidence.ts#buildLensEvidence` (lines 62-96).
- Evidence: `JSON.parse(...) as Record<string, unknown>`; the checker validates only `kind`,
  `years`, attempt-set length, `scenarioSeed`, bands and lens length. `schemaVersion`, `driver`,
  `ruleset`, `days`, `allFields` and `seeds` are never checked. The committed artifact declares
  `ruleset: "standard"` (`docs/reference/scripted-year-baseline.json` line 5), which is not a value
  of the live `RulesetId = 'realism_v1'`
  (`src/farmbench/engine/state/advanced-systems-state.ts` line 18). `reference-sample.ts` reads
  `allFields` from the unchecked artifact (lines 196-199).
- Effect: a v1 or mislabelled artifact with matching attempts is accepted; metadata can silently
  describe a different run than the numbers.
- Fix: define a TypeBox artifact schema and validate it with the shared Ajv instance inside
  `readReferenceArtifact`; narrow the return type; reject duplicate attempt seeds; regenerate with
  live `ruleset`/`days`/`allFields` values.

### RYH-05 - Harvested-lot comparison is vacuous: every committed attempt records 0 lots

- Where: `src/farmbench/runner/scripted.ts#buildScriptedRunResult` (lines 391-395) filtering
  `SCRIPTED_CROP_ROTATION` (line 31).
- Live-caller chain: `runScriptedFarmYears` (lines 461-645) -> `buildScriptedRunResult` ->
  `scripts/reference-year-common.ts#computeReferenceAttempts` (line 54) ->
  `scripts/check-reference-year.ts` numeric comparison (lines 211-228).
- Evidence: all three committed attempts record `harvestedCropLots: 0`
  (`docs/reference/scripted-year-baseline.json` lines 14-47); one-year runs are pinned at 0
  (`tests/unit/runner/scripted.test.ts` line 17) while a two-year run yields 1 (lines 73, 83). The
  year loop tolerates a harvest-less year only through `weatherKilled`/`workStalled`
  (`scripted.ts` lines 565-624).
- Effect: drift in lot minting could only move the value from 0, which the hash comparison would
  catch, but the lot-count field itself proves nothing; the documented guarantee that "the script
  dries and delivers its grain so crop lots settle" (`validity-evidence.md#Baselines`) does not
  describe the committed one-year reference.
- Fix: set `referenceYears()` to `2` (or count completed harvest work orders rather than morning
  inventory) so the reference mints and settles at least one lot; regenerate the artifact.

### RYH-06 - Mechanic-scenario NAV/profit fields are recorded but never compared; bands are never applied

- Where: `scripts/reference-year.ts` (lines 29-53) writes `mechanicScenarios` and `mechanicBands`;
  `scripts/check-reference-year.ts` (lines 262-330) reads them.
- Live-caller chain: `runReleaseWorkflow`/`check` -> `check-reference-year.ts` main ->
  `runSalesMechanicScenario` (lines 293-294).
- Evidence: the checker compares only `finalHash`, `ledgerBalanced`, `targetValueFlowCents`,
  `outcome` and `core` (lines 305-319); `seed`, `openingNavCents`, `terminalNavCents`,
  `profitCents`, `targetAccount` and `toolCodes` are discarded. `mechanicBands` is only
  equality-checked against constants (lines 277-285); no code computes a terminal/opening NAV ratio
  or tests it against `minTerminalNavRatio`/`maxTerminalNavRatio`.
- Effect: scenario profit/NAV drift with an unchanged state hash is invisible, and the published
  band is decorative.
- Fix: compare every recorded scenario field in the checker, and evaluate each scenario's
  `terminalNavCents / openingNavCents` against its band, failing outside it; otherwise remove the
  unenforced fields and bands from the artifact.

### RYH-07 - The 1-cent profitability floor is unreachable on the values it is applied to

- Where: `scripts/check-reference-year.ts#PUBLISHED_PROFITABILITY_FLOOR_CENTS` (line 26) and its
  two branches (lines 161-175).
- Live-caller chain: `check-reference-year.ts` main -> `computeReferenceAttempts`
  (`scripts/reference-year-common.ts` lines 22-59) -> `src/farmbench/engine/scoring.ts#scoreFarmRun`
  (`profitable: profitCents > 0`, line 1354).
- Evidence: both floor conditions are logically impossible for integer cents produced by
  `scoreFarmRun`; the branch never sees recorded artifact values. The actual recorded-flag check
  lives in `tests/unit/consequence-economics-calibration.test.ts` (lines 95-102), and the
  constant's doc comment ("every shipped reference seed must clear a modest positive NAV gain",
  line 25) contradicts the accepted, deeply negative committed attempts.
- Effect: the documented bidirectional floor protection is not implemented where the docs say it
  is; the committed reference year clears no gain and is still accepted (deliberately - the floor
  should not require profit).
- Fix: apply the two checks to the recorded attempt (or delete them, since numeric drift equality
  already catches a tampered flag) and reword the constant to say it polices flag agreement only.

### RYH-08 - The partial reference attestation is published but never called by any gate

- Where: `src/farmbench/validity/reference-sample.ts#collectPartialReferenceEvidence`
  (lines 183-254) and `#resolveReferenceSampleGate` (lines 143-181).
- Live-caller chain: `collectPartialReferenceEvidence` -> exported by
  `src/farmbench/public/ops-validity.ts` line 106; only non-test reference. `resolveReferenceSampleGate`
  is called internally at line 242 and in `tests/unit/validity/reference-attestation.test.ts`.
- Evidence: the attestation's `gate` is a private `ReferenceSampleGate`
  (`pass|fail|not-evaluated`), not a `ValidityGateResult`; no script imports it and V5 never sees it.
  It also hardcodes `runScriptedFarmYears(sampleSeed, 1, ...)` (lines 201-207) while reading only
  `allFields` from the artifact (lines 196-199).
- Effect: the one in-src helper that would sample the artifact honestly is dead code; it cannot
  change any publication decision.
- Fix: wire it into `createProductionVerifiers` as the V5 verifier (with the artifact validated and
  `years` taken from `referenceYears()`), or delete the export and its barrel entry.

### RYH-09 - `validity:gates --self-check` can never pass

- Where: `scripts/validity-gates.ts#runSelfCheck` (lines 335-431), `pass` at lines 425-429, CLI exit
  at lines 109-116.
- Live-caller chain: `scripts/validity-gates.ts` main `--self-check` -> `runSelfCheck` ->
  `collectAutomatedValidityEvidence` (lines 375-380) -> `validityReleaseReport` (line 395).
- Evidence: `collectAutomatedValidityEvidence` fills V6/V7/V9/V13 and architecture, never V1-V5 or
  V8 (`src/farmbench/validity/evidence.ts` lines 458-506); missing sections fail closed
  (`gates.ts` lines 540, 609-618, 1140-1142), so `release.publishable` is false and the command
  exits 1 on every invocation without operator-authored base evidence.
- Effect: the self-check is not a usable green gate; an agent or operator cannot distinguish a
  harness regression from the always-missing evidence.
- Fix: drop `release.publishable` from the self-check `pass` (keep publishing the release report as
  detail), or auto-fill the deterministic V1/V3/V5/V8 sections where possible; document the
  remaining opt-in sections.

---

## Low

### RYH-10 - Four recomputation loops, and partial-mode years are compared with themselves

- Where: `scripts/check-reference-year.ts#boundedReferenceAttempts` (lines 52-77) duplicates
  `scripts/reference-year-common.ts#computeReferenceAttempts` (lines 22-59); `--seeds` reads the
  horizon from the artifact (line 119) and then compares it to itself (line 145).
- Live-caller chain: `check-reference-year.ts` main -> `boundedReferenceAttempts` ->
  `runScriptedFarmYears` (only under `--seeds`).
- Evidence: also `reference-sample.ts` (lines 200-217) and `lensSeedProfitable`
  (`scenario-library.ts` lines 856-864) replay the same year with their own field choices.
- Effect: a new recorded field can be compared in one path and forgotten in another; an artifact
  claiming a wrong `years` passes the years check in `--seeds` mode.
- Fix: parameterise `computeReferenceAttempts(limit?)` and delete the copy; always compare against
  `referenceYears()`.

### RYH-11 - `--explain` omits lens and scenario differences

- Where: `scripts/check-reference-year.ts` `differences`/`recordDifference` (lines 121-139) and
  `--explain` output (lines 360-372).
- Live-caller chain: main -> `recordDifference` only from the years and attempt branches; lens
  problems at lines 343-357 and scenario problems at lines 289-330 never record a difference.
- Effect: `--explain` can print `differences: []` with `problemCount > 0`, so the operator gets no
  diff for a lens/scenario drift.
- Fix: record `{field, committed, recomputed}` for every lens/scenario field that mismatches.

### RYH-12 - Generator metadata drift, duplicated constants, and a non-atomic unsealed write

- Where: `scripts/reference-year.ts` lines 19-22 (constants duplicated in
  `scripts/check-reference-year.ts` lines 28-31), line 59 (`ruleset: 'standard'`), line 60
  (`days: 365`), line 72 (`writeFileSync`).
- Live-caller chain: `bun run reference:year` -> `scripts/reference-year.ts` main -> artifact.
- Evidence: `RulesetId` is `'realism_v1'` only
  (`advanced-systems-state.ts` line 18); the repo's persistence contract uses
  `src/farmbench/persistence/atomic-write.ts#writeFileAtomic`
  (`lat.md/persistence-formats.md#Atomic writes`); no `generatedAt` or payload hash is stamped.
- Effect: metadata can lie without failing any check; an interrupted regeneration can truncate the committed baseline; generator/checker constants can drift apart silently.
- Fix: derive metadata from live config/calendar, share constants from one module, write via
  `writeFileAtomic`, and stamp a canonical hash of the payload that the checker verifies.

### RYH-13 - Importing the checked-in floor constant executes a full reference run

- Where: `scripts/check-reference-year.ts` line 26 (`export const
  PUBLISHED_PROFITABILITY_FLOOR_CENTS`) in a module whose top level awaits the whole check
  (lines 115-358).
- Live-caller chain: any `import { PUBLISHED_PROFITABILITY_FLOOR_CENTS } from
  '../scripts/check-reference-year.ts'` -> module top-level await -> three 365-day runs + 120 lens
  pairs. The consumer test avoids this only by re-declaring the constant:
  `tests/unit/consequence-economics-calibration.test.ts` lines 47-48 ("cited, not imported").
- Effect: the constant is not safely importable, so it will drift from its copies.
- Fix: move the constant to a side-effect-free module (for example
  `scripts/reference-year-common.ts`) and import it everywhere.

---

## Not reproduced

The suspected "drift check compares only the `profitable` boolean" seam is **not** present in
`scripts/check-reference-year.ts`: `finalHash`, `outcome`, opening/terminal NAV, profit and
harvested-lot counts are all compared (`check-reference-year.ts` lines 187-228), and the lens
check compares the priced delta and both hashes (`scenario-library.ts` lines 989-1023). The
boolean-only seam is instead in V5 (`RYH-01`), where `{ticks, navCents, viable}` is accepted on
assertion.
