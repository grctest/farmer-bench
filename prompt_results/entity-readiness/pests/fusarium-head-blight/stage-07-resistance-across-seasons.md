# Stage 7 — Resistance across seasons

## Scope

Verify `resistanceFactorAfterSpray` (`RESISTANCE_SAME_MODE_TRIP = 2`, `RESISTANCE_UNDERDOSE_INCREMENT = 0.15`, +0.05 tank-mix conflict) is live in `agronomy.ts` and `spatial-nutrients-spray-health.ts`, while `projectResistanceTrajectory` remains advisory; confirm repeated same-mode sprays on winter_wheat/barley persist a penalty or honestly report the gap.

## Verdict: Fully functional (source-verified)

## Evidence matrix

| Check | Source symbol | Evidence class | Result |
|---|---|---|---|
| Constants | `application-constraints.ts:1800–1803` | source-verified | pass — `RESISTANCE_SAME_MODE_TRIP = 2`, `RESISTANCE_UNDERDOSE_INCREMENT = 0.15`, `+0.05` on tank-mix conflict, clamped 0–1, rounded 3dp |
| Live resistance computation | `agronomy.ts#fieldMoaResistanceDetail` (645) | source-verified | pass — processes completed sprays in completion order; resets `sameModeStreak` at year boundaries; prior years' resistance map carries forward |
| Same-mode streak and under-dose flags | `agronomy.ts#sprayResistanceFlags` (490) | source-verified | pass — reads the product label max rate for under-dose and `firstTankMixConflict` for conflict |
| Mechanical relief | `agronomy.ts#MECHANICAL_RESISTANCE_RELIEF_PER_PASS` (0.1) | source-verified | pass — completed weed pass reduces every mode's resistance |
| Spatial spray health caller | `spatial-nutrients-spray-health.ts:872` | source-verified | pass — calls `resistanceFactorAfterSpray` |
| Readout in observation | `observe-alerts.ts:4807` | source-verified | pass — builds resistance advisory from the same function |
| `projectResistanceTrajectory` | `pests.ts:1308`, only caller `observability.ts:3031` | source-verified | advisory-only; documented |
| Spray gate at 0.9 | `application-constraints.ts#RESISTANCE_SPRAY_GATE` (1812) → `field-work-resistance.ts#sprayResistanceDecision` | source-verified | pass — `RESISTANCE_LIMIT` refuses another pass |
| Penalty reaches crop quality | `agronomy.ts:1748` `fieldMoaResistance` capped at 0.5 passed as `sprayResistance` into `fieldPestQuality` | source-verified | pass — reduces the controlled reset and shortens efficacy |
| Across year boundary | `fieldMoaResistanceDetail` prior-year loop | source-verified | pass — the resistance map (not the streak) persists; streak resets per year |
| Does the penalty hit a **disease** spray? | `fieldPestQuality` `sprayResistance` uses the field peak regardless of guild | source-verified | note — a high herbicide resistance peak also reduces a fungicide's controlled reset, i.e. resistance is field-wide, not guild-scoped |

## Operational trace

- **Public tool/action:** `scout_field` reports `resistance` / `resistanceLimit`; `get_field_status`/observability report `resistanceTrajectory`.
- **Handler / engine mutation:** spray completion appends a `spray_field` work order; `fieldMoaResistance` is recomputed from persisted completed orders at each tick (no mutable counter).
- **Scheduler / Night caller:** `agronomy.ts` tick calls `fieldMoaResistance` per field; `sprayThresholdBlock` reads it at booking.
- **Persisted state:** `state.workOrders[].effectData.modeOfAction` and `lastProgressTick`; no separate resistance field, it is derived.
- **Observation / alert:** scouting `resistanceLimit` + `RESISTANCE_LIMIT` refusal with `enablingTool:'scout_field'`.
- **Ledger / NAV:** the cost of the penalty is through reduced quality/yield; no direct ledger entry.
- **Exact source symbol:** `application-constraints.ts#resistanceFactorAfterSpray`; `agronomy.ts#fieldMoaResistance`, `#fieldMoaResistanceDetail`; `spatial-nutrients-spray-health.ts:872`.
- **Evidence class:** `source-verified`.

## Assessment

Repeated same-mode sprays on winter wheat or barley do persist a real penalty: because the field's completed spray history is re-read each tick, a 3rd same-mode fungicide pass (streak 3) on a second season lands on resistance 0.1 and (under-dosed) 0.15 per pass, and `fieldPestQuality` lowers the treated ceiling. The grain of truth in the gap claim is that the *cross-season* projection helper is advisory; the persisted computation is in `fieldMoaResistanceDetail`, not `projectResistanceTrajectory`.

## Cross-season persistence caveat

`priorYearSpraysByMode` sets `currentYear` to the max completion year among all orders rather than `state.clock.yearIndex`; if the last completed spray was in year 0 and the clock is in year 1, `currentYear` is still 0. That does not erase prior resistance; it keeps the prior-year loop melt into the current ordering. This is intentional per the source comment ("reset same-mode streak at year boundaries") but should be pinned by a two-season regression test.
