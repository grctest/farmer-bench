# Stage 7 — Resistance across seasons

**Stage verdict: Fully functional for the field-level (whole-field) path; one low-severity zoned approximation (SCL-11).**
Evidence: source-verified.

## Live resistance path

- `resistanceFactorAfterSpray(current, { underDosed, sameModeStreak, tankMixConflict })` — `src/farmbench/engine/application-constraints.ts:1814-1838`:
  - `underDosed` adds `RESISTANCE_UNDERDOSE_INCREMENT = 0.15` (`application-constraints.ts:1803`)
  - `sameModeStreak >= RESISTANCE_SAME_MODE_TRIP` (2, `application-constraints.ts:1800`) adds `0.1 * (streak - 1)` — the first two passes add nothing and the third adds 0.1
  - `tankMixConflict` adds `0.05`
  - clamped to `[0, 1]`.
- `agronomy#fieldMoaResistance` / `fieldMoaResistanceDetail` (`agronomy.ts:535-645`) rebuilds resistance from completed spray work orders per mode of action in completion order. `underDosed` and `tankMixConflict` come from `sprayResistanceFlags` (`agronomy.ts:507-533`), which read the persisted `effectData.rateLPerAcre` and `tankMixIds`; `tankMixConflict` uses `firstTankMixConflict`. Prior-year, same-mode orders are carried in by `priorYearSpraysByMode` and the streak resets at a year boundary; mechanical weed passes relieve 0.1.
- `agronomy.ts:1737` passes `Math.min(0.5, fieldMoaResistance(state.workOrders, field.id))` into `fieldPestQuality`, where it reduces the post-spray pressure suppression while the spray is recent. Once resistance reaches `RESISTANCE_SPRAY_GATE = 0.9` (`application-constraints.ts:1812`), `sprayThresholdBlock` refuses another pass.
- `spatial-nutrients-spray-health.ts:867-876` is the live zoned path; it calls the same helper.

`projectResistanceTrajectory` (`pests.ts:1308`) is only read by `get_spray_stop_status` (`observability.ts:3031`) and is correctly advisory.

## Cross-season persistence

Completed work orders are never pruned by the tick or year boundary, so a year-2 `fieldMoaResistance` still sees year-1 same-mode orders. A second season of dry bean therefore inherits the mode history, and `landed` pressure is also reinforced by `fieldHistory` through the inoculum term in `cropWeatherStress`.

## Findings

- **SCL-11 (Low).** The zoned path passes `sameModeStreak: (zone.sprayApplications ?? 0) >= 2 ? 2 : 0`, which is a count of all sprays rather than a same-mode streak, and hardcodes `tankMixConflict: false`. On a zoned field alternation does not clear the trip and an antagonistic tank mix is not counted.

## Evidence matrix

| Gate | Claim | Source symbol | Class | Result |
|---|---|---|---|---|
| Executed | same-mode repeat compounds resistance | `application-constraints.ts:1814-1838`, `agronomy.ts:535-645` | source-verified | pass |
| Executed | under-dose and tank-mix conflict add increments | `agronomy.ts:507-533` | source-verified | pass |
| Effective | resistance lowers post-spray suppression | `agronomy.ts:1737`, `fieldPestQuality` | source-verified | pass |
| Effective | resistance >= 0.9 blocks another pass | `sprayThresholdBlock` (`field-work-resistance.ts`) | source-verified | pass |
| Durable | resistance carries into next year | `priorYearSpraysByMode` (`agronomy.ts:535`), no work-order pruning | source-verified | pass |
| Advisory separation | trajectory is hypothetical | `observability.ts:3031` only | source-verified | pass |
| Zoned accuracy | mode-aware streak and tank-mix flags | `spatial-nutrients-spray-health.ts:872-876` | source-verified | **fail (SCL-11)** |
