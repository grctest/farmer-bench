# 01 — Acreage tolerance and FSA spot check

## Intent (docs)

`lat.md/information-programs.md#Programs` states that acreage reports are keyed by `acreageReportKey`, spot-checked by `acreageSpotCheck` against `FSA_ACREAGE_SPOT_TOLERANCE_PCT`, and that a rejected spot check posts nothing while keeping one `ACREAGE_SPOT_CHECK_FAILED` notice per crop-year. `lat.md/information-programs.md#Final program readout` adds that the read path derives the filed-versus-planted variance through the same helper and cannot invent eligibility settlement would reject.

## Source path

- `FSA_ACREAGE_SPOT_TOLERANCE_PCT` — `src/farmbench/engine/programs.ts:923` — literal `5` (percent).
- `acreageSpotCheck` — `src/farmbench/engine/programs.ts:1748` — default tolerance from the constant; `variancePct <= tolerancePct` passes, otherwise `FILED_EXCEEDS_PLANTED` (over-filing) or `PLANTED_ACRES_MISMATCH` (under-filing); `plantedAcres <= 0` fails `PLANTED_ACRES_MISMATCH` at variance 100.
- `postFsaArcPlc` — `src/farmbench/engine/programs.ts:1515`, spot-check call at line 1588 — reads `filedAcreageFor(apps, yearIndex, crop)` and state-derived `fsaPlantedAcresForCrop`; on failure emits `ACREAGE_SPOT_CHECK_FAILED` and `continue`s without posting.
- Direct-boundary companion: `file_acreage_report` (`src/farmbench/tools/registry/finance.ts:2020`) rejects `filedAcres > farmAcreageForAid(state)` with `INVALID_ACRES`.
- Boundary: `validateToolArgs` (`src/farmbench/runner/tool-validation.ts:252`) rejects unknown extra keys (`additionalProperties: false`) and wrong types; declared numeric `filedAcres` values reach the handlers.

## Observed runtime behaviour (seed `1`, day 1)

| Call / input | Result |
|---|---|
| `acreageSpotCheck(105, 100)` | `passed: true`, `OK`, variance 5% (inclusive) |
| `acreageSpotCheck(106, 100)` | `passed: false`, `FILED_EXCEEDS_PLANTED`, variance 6% |
| `acreageSpotCheck(200, 100)` | `passed: false`, `FILED_EXCEEDS_PLANTED`, variance 100% |
| `acreageSpotCheck(50, 0)` | `passed: false`, `PLANTED_ACRES_MISMATCH`, variance 100% |
| `file_acreage_report` 540 acres (farm 40) | `INVALID_ACRES`, `eligibleAcres: 40`, no state change |
| `file_acreage_report` 40 acres | `OK`, persisted `acreage_report:0:corn:40:1` |
| `apply_grant` arc_plc with `answers.filedAcres: 999` | `OK`, persists `acreage_report:0:corn:999:1` (see note) |
| Finance Night day 215, inflated 40-acre corn filing | `ACREAGE_SPOT_CHECK_FAILED` — `FILED_EXCEEDS_PLANTED (evidence base_acres)`; `gov_payments` Δ0; NAV Δ0; no `fsa_paid` marker |

## State changes, rejection codes, score effect

- Rejection codes: `INVALID_ACRES`, `FILED_EXCEEDS_PLANTED`, `PLANTED_ACRES_MISMATCH`, `ACREAGE_SPOT_CHECK_FAILED`.
- Rejected flings do not write the `fsa_paid:<year>:<crop>` marker and post no ledger entry; `gov_payments` and NAV are unchanged (score effect 0).
- The Night spot check is state-bound: `postFsaArcPlc` derives planted evidence from fields/base acres, never from a caller field.

## Note (defence in depth)

`apply_grant`'s `answers.filedAcres` branch (`src/farmbench/tools/registry/programs.ts:1229-1378`) persists the reported acres without the `farmAcreageForAid` bound that `file_acreage_report` enforces. It cannot mint: the Night spot check rejects it and every other consumer clamps to `min(report, insured, farmEligible, fieldEligible)`. See findings-and-fixes.md.

## Status

- Evidence class: `runtime-probed` (seed `1`) + `source-verified`
- Outcome: **pass** — over-filing is rejected outside the 5% tolerance; no payment posts.

## Post-fix note (2026-12-30)

Findings 1 from the original audit is implemented: `apply_grant` now rejects
`answers.filedAcres` above `farmAcreageForAid(state)` with `INVALID_ACRES`
(`eligibleAcres`, `enablingTool: 'get_fields'`) before mutating applications,
matching `file_acreage_report`. Fresh probe (seed `1`):
`apply_grant { programId: 'arc_plc', answers: { election: 'PLC', crop: 'corn', filedAcres: 999 } }`
→ `INVALID_ACRES`, `eligibleAcres: 40`. The Night spot check still rejects a
persisted legacy inflated filing with `ACREAGE_SPOT_CHECK_FAILED` and posts
nothing. New regression test: `apply_grant rejects filed acreage above the farm
ceiling` in `tests/unit/engine/fsa-arc-plc-night.test.ts`.
