# Stage 6 - Live path versus advisory

## Verdict: fully functional

`advanceWasteNightTick` is called from `finance/lending-night.ts`, and
`wasteInspectionOutcome` is called from `automation.ts` as well as from the Night
tick itself.

## Evidence matrix

| Symbol | Callers | Status | Source | Evidence |
| --- | --- | --- | --- | --- |
| `advanceWasteNightTick` | `covenantsNight` (Night) | live | `lending-night.ts:181` | source-verified |
| `wasteInspectionOutcome` | `advanceWasteInspectionNight` (automation), `advanceWasteNightTick` | live | `automation.ts:436`; `waste-system.ts:662` | source-verified |
| `runNightAutomations` | scheduler Night | live | `engine/scheduler/index.ts:2102` | source-verified |
| `chargeWasteDuty` | collect/contain tools, Night inspection, unsafe forage | live | `waste-system.ts:172` | source-verified |
| `nextCollectionDay` | none internal (public barrel only) | advisory | `waste-system.ts:135-147` | source-verified |

## Trace

- Two Night paths inspect waste: the scheduler's `advanceWasteInspectionNight`
  (before finance) and the finance `covenantsNight` call to
  `advanceWasteNightTick` (after). They use different liability handling (see
  WD-01/WD-03).
- `nextCollectionDay` is exported publicly but has no internal caller; the
  collection schedule is derived directly, so it is a helper, not an implemented
  loop -> WD-07.
