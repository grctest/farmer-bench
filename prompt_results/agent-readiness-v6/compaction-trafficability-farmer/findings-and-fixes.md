# Findings and fixes - compaction-trafficability-farmer

Audit basis: fixed seed (e.g. `--seed 1`), ruleset `realism_v1`, default opening scenario, 365-day horizon. Source-only; runtime not re-probed.

| ID | Severity | Finding | Evidence | Fix | Regression scenarios |
|---|---|---|---|---|---|
| CT-01 | Medium | Trafficability is enforced per path rather than by one shared gate, so coverage depends on each handler remembering the check. | **source-verified**: the work-order path uses `isTrafficable(field.soil) || trafficOverride` at `src/farmbench/tools/registry-work-orders.ts:655`; `src/farmbench/tools/registry/field-work.ts:195` checks `field.trafficable` for planting; `hire-contractor.ts:311` checks only till; `src/farmbench/engine/coop-system.ts:881,1112` check their own paths. | Extract one `assertTrafficable(field, operation, override)` helper in `src/farmbench/engine/soil.ts` and call it from every booking/activation path (work orders, contractor, coop, direct tools). | Positive: every operation refuses an untrafficable field by default. Negative: a direct contractor spray path proceeds today. |
| CT-02 | Medium | `trafficOverride: true` has no capability or disclosure prerequisite. | **source-verified**: `registry-work-orders.ts:393` takes the boolean from input and passes it to the gate; the mud penalty is priced later in `machinery-system.ts#workOrderFuelBurnL`/wear. | Require an explicit `acknowledgeMudPenalty` flag (or a track/wide-tyre capability) before honouring the override, and echo the estimated extra fuel/wear in the booking response. | Positive: an override without acknowledgement is refused with a specific code. Negative: current code accepts a bare boolean. |

## Resolved items re-checked (not re-reported)

- CT-03: `applyTileBlowout` is called from `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil` and emits `NOTICE-TILE-BLOWOUT`; `repairTileBlowout` lives in `tile-drainage.ts` (stage 3).
