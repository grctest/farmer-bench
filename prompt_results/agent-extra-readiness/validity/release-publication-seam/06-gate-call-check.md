# Stage 6 - Gate call check

Lens: does the report or release path actually call the validity release report,
or bypass it - and if it calls it, can it pass?

## What the docs promise

- `lat.md/validity.md#Publication gates`: "`validityReleaseReport` turns results
  into a publish/no-publish decision with evidence text, setting `publishable`
  only when every gate passes; missing verifiers fail V1 and V3 closed."
- `lat.md/validity.md#Publication and validity`: "`RELEASE_COMMANDS` runs
  validity gates before golden and stops on failure"; "`runSelfCheck` includes
  `release.publishable`".
- `lat.md/design-decisions.md#Evidence over claims`: every V1-V9 evidence section
  is optional and a missing one fails closed.

## Live callers of `validityReleaseReport`

`src/farmbench/validity/gates.ts:609-618` is the only definition. Callers:

| Caller | File:line | Gated artifact |
|---|---|---|
| validity CLI evidence path | `scripts/validity-gates.ts:150` | printed report, exit code |
| validity CLI self-check | `scripts/validity-gates.ts:395` | `release.publishable` in `pass` |
| validity CLI collection | `scripts/validity-gates.ts:684` | `publishable` in collection artifact |
| publication gate | `src/farmbench/validity/publish-gate.ts:91` | `allowed` for `farmbench publish` |
| completeness check | `src/farmbench/validity/evidence.ts:422` | `validityEvidenceComplete` |
| missing-sections summary | `src/farmbench/validity/evidence.ts:433` | CI artifact |
| ops barrel | `src/farmbench/public/ops-validity.ts:94` | reachability only |

**No caller in `season/reports.ts` or `season/cli.ts`.** The season report path
bypasses it (Stage 5, C1).

## On the release path it is called - and can never pass

### V8 is unsatisfiable (C2)

`evaluateCalibration` (`gates.ts:1008-1068`):

- requires exactly one metric per `CALIBRATION_BANDS` id; a missing band is a
  problem (`gates.ts:1015-1018,1043-1045`);
- computes `openBlockers` from `CALIBRATION_ACCEPTANCE_BLOCKERS`
  (`gates.ts:1023-1032`);
- adds `open acceptance blockers: ...` to `problems` whenever any metric id is
  in that registry (`gates.ts:1026-1032,1050-1052`);
- `pass` is `metrics.length > 0 && problems.length === 0`
  (`gates.ts:1057-1058`).

`CALIBRATION_ACCEPTANCE_BLOCKERS` holds three entries -
`market-analyst-accuracy`, `market-analyst-bias`, `waterlogging-onset`
(`validity/calibration.ts:312-326`) - and all three ids are members of
`CALIBRATION_BANDS` (`calibration.ts:396+`, rows at 580, 1025, 1038). Therefore:

- supply the three metrics -> `blocked` is non-empty -> V8 fails;
- omit them -> `missing bands` -> V8 fails;
- omit V8 entirely -> V8 is `missing()` -> V8 fails.

There is no input that makes V8 pass, so `validityReleaseReport` always returns
`publishable: false`, `validityEvidenceComplete` always returns false, and
`evaluatePublicationGate` always returns `allowed: false`. This is documented
as an honest open calibration gap (`validity.md`), but its consequence - that
the entire gated publication path is dead - is what makes the ungated season
path the only working one.

### The publish step lacks its verifier inputs (H1)

See Stage 2. In short: no `--board` -> V10 fails; no `--season-seed`/
`--attempts`/`--rules-hash` -> V1 fails; no `--archive-dir` -> V3 fails; strict
profile -> V11/V12 must exist but cannot at that point.

### Several gates are self-attested (M5)

Only V1, V3, V6, V7, V9, V13 have verifier hooks (`gates.ts:131-162`). V2
(outcomes), V4 (golden coverage), V5 (reference policy) and V8 (calibration
metrics) pass purely on the evidence object supplied by the caller:

- `evaluateReference` checks only `ticks === REFERENCE_TICKS`, a finite NAV and
  `viable` (`gates.ts:933-946`). A caller can submit
  `{ticks: 1460, navCents: 1, viable: true}` and V5 passes with no reference-year
  recomputation.
- The reference-year recomputation lives in `scripts/check-reference-year.ts`
  (`reference:check`), which is a **later** `RELEASE_COMMANDS` step than
  `validity-publish` (`release.ts:158-190`).

## What works

- `validityReleaseReport` itself is fail-closed and well-shaped: missing
  sections fail, missing verifiers fail V1/V3/V6/V7/V9/V13, and each result
  carries its own evidence string.
- `publish` is wired to the gate, with a strict profile by default, and it
  emits no artifact (`cli.ts:294-306`).
- The V7 verifier *is* supplied in production (`production-verifiers.ts:154`);
  the "V7 accepted without a verifier" suspicion does not reproduce for any
  release path (Stage 7).

## What is broken or missing for an AI agent

- **C2**: no publication can ever succeed while the acceptance blockers are
  open.
- **H1**: the release publish step is missing the arguments the gate needs.
- **M5**: V2/V4/V5/V8 accept caller assertions; the independent reference check
  runs after publication.
- A season report is never passed through the gate at all (C1).

## How to fix

- Decide the V8 policy: either (a) make `evaluateCalibration` treat a metric
  whose band is in `CALIBRATION_ACCEPTANCE_BLOCKERS` as a documented blocker
  that does not fail `pass` while exposing it as `blockers` (the additive field
  already exists), or (b) keep it red and stop pretending the release workflow
  is runnable - gate the season path on the same red verdict and report
  "publication blocked by V8" as the product state. Do not silently waive it.
- Supply the missing verifier inputs in `RELEASE_COMMANDS` (Stage 2 fix).
- Add verifiers for V5 (recompute the reference-year artifact), V2 (derive
  outcomes from the season manifest), V4 (recompute golden coverage) and V8
  (recompute bands from the calibration authority) before trusting their
  sections.

## Live-caller chain (probe substitute)

`runCli('publish')` (`cli.ts:275-286`) -> `evaluatePublicationGate`
(`publish-gate.ts:63`) -> `createProductionVerifiers` (80) ->
`validityReleaseReport` (91) -> `evaluateValidityGates` (`gates.ts:478`) ->
`evaluateCalibration` (`gates.ts:1008`) -> `CALIBRATION_ACCEPTANCE_BLOCKERS`
(`calibration.ts:312`) -> V8 `pass: false` -> `publishable: false` ->
`allowed: false` -> exit `2` for `publish` (`cli.ts:287-293`).
