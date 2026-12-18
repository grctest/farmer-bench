# Stage 4 — Best and worst use

Result: **fully functional**. Gates: E pass · R pass · X pass · F pass · O pass · S pass · P pass. Evidence class: **source-verified**.

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Correct rate/timing/window preserves efficacy and controls weeds | `src/farmbench/engine/crop-operations.ts#applySprayWorkOrderCore` — `sprayCoverageEfficacy`, `scoutingEfficacyFactor`, `sprayEfficacyMultiplier` (1016–1087) | source-verified |
| Over-rate phytotoxicity and carryover are priced | `crop-operations.ts` (985–1012, 1167–1185); `application-constraints.ts#RESISTANCE_ACCRUAL_PER_SAME_MODE_PASS` (1816) | source-verified |
| Under-rate trains resistance and forces retreatment | `application-constraints.ts#subLabelRateOutcome`, `#resistanceFactorAfterSpray` (1785), `#RESISTANCE_UNDERDOSE_INCREMENT` (1777); `crop-operations.ts` (1002–1012) | source-verified |
| Out-of-window / stale / drift / streaky setups lose efficacy observably | `work-order-label-checks.ts#applySprayLabelChecks` (64–240); `crop-operations.ts` (1013–1089); `sprayer-hygiene.ts#storageEfficacyFactor` (898–924) | source-verified |
| Repeated same-mode selections compound through agronomy and pests | `engine/agronomy.ts` (669, 720); `engine/pests.ts` (1320) | source-verified |
| Warnings and violations reach the agent | `work-order-label-checks.ts` (170–239); `engine/observe-alerts.ts#fieldDecisionProjection`; `engine/observe.ts#buildObservation` | source-verified |

## Complete trace

- **Public tool/action and schema:** `spray_field` (stage 3) with optional `nozzleId`, `pressurePsi` (15–120), `boomHeightM` (0.3–1.5), `waterVolumeLPerAc` (20–400), `tankMixIds` (max 4, compatibility checked), `expiredStockOverride`, `strict`/`strictLabelMode`; companion reads `scout_field`, `get_field_status`, `get_crop_protection_label`, `get_advice`.
- **Registration and availability:** same single `field_work` entry; no second "best use" handler; `sprayThresholdBlock` requires a fresh scouting read on crops with a published pest profile (`lat.md/crops.md#Soil`).
- **Handler:** `createSprayWorkOrder` validates setup bounds and tank mix, records non-blocking violations through `applySprayLabelChecks`, and stamps `effectData` with setup/ticket fields; `duplicateSprayForField` blocks identical re-bookings within `DUPLICATE_SPRAY_WINDOW_DAYS = 7`.
- **Engine mutation:** `#applySprayWorkOrderCore` composes `efficacyFactor` from stock efficacy × bloom notice × setup coverage × drift deposit × scouting × sub-label factor; `resistanceBump` adds under-dose and low-efficacy increments; `sprayDamage` and `herbicideCarryover` rise with over-rate; `weedSeedbank` is reduced only by effective herbicide passes and rises on escapes; `sprayRateByProduct` accumulates for the annual cap; `rei`, plant-back and residue stamps are written.
- **Scheduler/Night caller:** same completion path as stage 3; `application-constraints.ts#carryoverPlantBackDays` / `#carryoverPlantBackMet` are consumed by the planting gate in `field-work.ts` lines 321–360, so carryover has a live downstream consequence.
- **Persisted state and invariants:** `field.sprayDamage`, `field.herbicideCarryover`, `field.weedSeedbank`, `field.sprayRateByProduct`, `field.rei`, `field.plantBack*`, per-field resistance stamps in agronomy/pests, hygiene storage records. Invariants: `assertStateInvariants` → `assertSprayerHygieneState`; carryover and damage are bounded by `Math.min(1, ...)`.
- **Observation/alert:** tool response `warnings` (for example `over_rate:`, `under_rate:`, `streaky_coverage:`, `annual_rate_exceeded`, `POLLINATOR_ADJACENCY`), violation records feeding the Night inspection lottery, `fieldDecisionProjection`, `get_field_status` yield-limiters and pest reads carrying confidence.
- **Ledger/NAV settlement:** over-rate does not mint cash — the same litres are debited at the booked rate; extra chemical is charged by the machinery night pass (`crop-operations.ts` comments 878–881). Yield/quality deltas flow to `crop-valuation.ts#growingCropValueCents` and harvest lots.
- **Exact source symbols:** `src/farmbench/engine/application-constraints.ts#resistanceFactorAfterSpray`, `#subLabelRateOutcome`, `#RESISTANCE_ACCRUAL_PER_SAME_MODE_PASS`; `src/farmbench/engine/crop-operations.ts#applySprayWorkOrderCore` (985–1215); `src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks`.
- **Evidence class:** source-verified.

## Positive / negative shape

Correct full-rate, in-window, scouted, clean-equipment pass → high `efficacyFactor`, low resistance bump, seedbank reduction, no damage stamp. Over-rate (>1.5× label) → `sprayDamage`, carryover uplift. Under-rate (<0.85× label) → `underDosed`, `RESISTANCE_UNDERDOSE_INCREMENT = 0.15`, seedbank escape and retreatment need. Repeated same-mode passes → `RESISTANCE_SAME_MODE_TRIP = 2` then `+0.1` per extra pass. All are observable through warnings, field status and pest reads.
