# Standstill authority and duration

## Scope

`orderStandstill` and `REPORTABLE_STANDSTILL_DAYS` must hold a reportable
standstill for its full window and must not honour a caller-shortened duration.

## Anchors

- `src/farmbench/engine/livestock-reportable.ts#REPORTABLE_STANDSTILL_DAYS` (`:53`): `30`.
- `src/farmbench/engine/livestock-reportable.ts#orderStandstill` (`:275`) — a
  calibrated reportable response ignores caller `standstillDays` and keeps the
  state-owned duration; HPAI poultry receives the 6.2-mile control zone.
- `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` — decrements
  `daysRemaining` once per Night and clears the disease at zero.
- `lat.md/livestock-systems.md#Movement, processing, and reportables` —
  `REPORTABLE_STANDSTILL_DAYS` of 30 and a 0.5 depopulation indemnity.

## Runtime probe (seed 1)

- `orderStandstill(H-001, {pathogen: "high_path_ai"})` → `reportable: true`,
  `standstillDays: 30`, `movementBlocked: true`, `daysRemaining: 30`,
  `quarantined: true`, `controlZoneMiles: 6.2`.
- Calling with `standstillDays: 1` still returns 30, `daysRemaining: 30`, and
  echoes `ignoredArgs: ["standstillDays"]`. Through the dispatcher,
  `report_disease` with `standstillDays: 1` returns the same 30 and creates
  `DZONE-high_path_ai-0` with `daysRemaining: 30`.
- `orderStandstill` for a non-reportable pathogen (`coccidiosis`) returns
  `reportable: false` and leaves the herd untouched.
- Night-by-night over the full window (`advanceHerdDisease`, seed 1):
  `daysRemaining` falls 29, 28, … 1 across nights 1–29 with `quarantined: true`
  and `issueMovementCertificate` returns `allowed: false` reason
  `"standstill active for high_path_ai"` every night; on night 30 the disease
  clears (`daysRemaining: null`) and the movement is allowed. The blocked set is
  nights 1–29; night 30 is the first allowed night.

## Verdict

**Pass.** The state-owned 30-day window is authoritative, caller-shortening is
ignored, and the movement gate blocks for the full published window.

Evidence class: `runtime-probed`.
