# Projections are inert

## Scope

`survivorsAfterDays` and the genetics helpers must not change inventory or cash.

## Docs

- `lat.md/livestock-systems.md#Genetics and breeding` (line 9): `projectHerdStructure` and `replacementRate` are projections with no live caller in the tick; `selectMatings` is advisory; `getGeneticsStatus` accepts replacement-rate assumptions only for the read-only projection.
- `lat.md/scoring.md#NAV and outcomes` (line 9): terminal herd value and structure write-downs have one authority; planning projections never enter the NAV sum.

## Source

- `src/farmbench/engine/calibrated-livestock.ts#survivorsAfterDays` (line 292) is a pure exponential-decay function.
- `src/farmbench/engine/calibrated-livestock.ts#cohortSurvivorProjection` (line 303) wraps it with `advisoryOnly: true`; it has no tool or tick caller (it is re-exported from `engine/livestock.ts`).
- `src/farmbench/engine/livestock-genetics.ts#projectHerdStructure` (line 388) is pure; its only caller is `replacementPressureView` (line 647), which is projected into `get_observation` (`engine/observe-views.ts:1361`) only when a genetics ledger exists.
- `src/farmbench/engine/livestock-genetics.ts#selectMatings` (line 294) returns a ranked recommendation list; used by `get_genetics` and `manage_livestock action=genetics|mating_plan` (`tools/livestock/registry-livestock-depth.ts:1017-1045`), both returning `state` unchanged.
- `tools/livestock/registry-livestock-depth.ts#getGeneticsStatus` (line 926) validates the optional replacement-rate assumptions (0..1) and returns `VALIDATION_ERROR` otherwise; it never mutates the herd.

## Runtime evidence (seed 1)

| Call | Result |
|---|---|
| `survivorsAfterDays('beef_feedlot', 100, 30)` | `99.40173675638027` (pure) |
| `cohortSurvivorProjection('beef_feedlot', 100, 30)` | `{ projectedSurvivors, projectedLosses, advisoryOnly: true }` |
| `projectHerdStructure({ cohorts:[{ageYears:1,head:100}], annualCullRate:0.2, years:2 })` | `100 → 98 → 96` (pure snapshots) |
| `selectMatings({ sires:[], dams:[] })` | `[]` (pure) |
| dispatcher `get_herd_status` + `get_genetics` + `get_observation` | each `code: 'OK'`; before/after `stateHash` identical; `navDelta: 0`, `cashDelta: 0`, receivables unchanged |

## Rejection codes

- `VALIDATION_ERROR` for replacement-rate assumptions outside `0..1`.
- `VALIDATION_ERROR` (`genetics requires sire and dam candidates`) when no candidates exist.
- `UNKNOWN_ID` for an unknown herd id.

## Verdict

**PASS.** All survivor and genetics projections are pure or read-only. No inventory, cash, ledger or NAV movement was observed.
