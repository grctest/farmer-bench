# 3. Best and worst conditions.

## Scope

Best is a sound, dry, well-drained barn with adequate head capacity and a clean, level, enclosed shed; worst is a storm-torn roof, a flooded site, an overstocked barn, or machinery parked outside through a wet freeze. Verify `applyStructureWeatherDamage` and `protectAssetsFromFlood` reach both structures through live callers, that failed capacity actually removes 20 head of housing, and that `buildObservation` publishes condition, storm/flood exposure and the next enabling repair or protection tool before the loss.

## Evidence matrix

| Claim | Source | Evidence class | Result |
|---|---|---|---|
| Storm damage is a live Night path | `src/farmbench/engine/events.ts:1185-1207` calls `applyStructureWeatherDamage` then `applyMachineStormDamage` for every triggered event in `STORM_DAMAGE_EVENT_IDS ∪ STRUCTURE_DAMAGE_EVENT_IDS` (storm, wind, hail, derecho, blizzard, winter_storm, fire) | source-verified | Passes; live caller exists |
| Flood exposure is a live Night path | `events.ts:1208-1227` calls `applyFloodAssetExposure` only when `clock.phase === 'night'`, a `flood` event is active and an open `flood` incident exists | source-verified | Passes; flood incidents are opened from the event loop (`events.ts:1102-1140`) |
| Both structures are reached | When `structureIds` is omitted and `fieldId` is undefined, `applyStructureWeatherDamage` maps **every** structure; `applyFloodAssetExposure` maps every structure | source-verified + in-process source evaluation | Passes; barn and shed both dropped 70 → 30 on `severity` 5 (capped) and 70 → 55 on flood |
| Failed capacity removes 20 head | `barnCapacityLossHead` + `invokeMoveHerd` | source-verified + in-process source evaluation | Passes; 100 → 80 usable head at `condition <= 20` |
| Condition model differentiates sound vs storm-torn | `applyStructureConditionWrite` re-prices `resaleValueCents` from the stable full-condition basis on every write | source-verified + in-process source evaluation | Passes; 3 571 429 → 1 071 429 at condition 30 |
| Observation publishes condition + exposure + next tool | `observation.infrastructure.structures[].{condition,resaleValueCents,stormDamagePct,floodProtected,cause,enablingTool}` (`observe-views.ts:3661`); `STRUCTURE_STORM_DAMAGE → repair_structure`, `FLOOD_ASSET_DAMAGE → protect_flood_assets` (`observe-alerts.ts:5610-5612`) | source-verified + committed-artifact (BMS-10) | Passes |
| Flood mitigation is reachable and priced | `protect_flood_assets` (`src/farmbench/tools/registry/infrastructure.ts:925`); free during an active/forecast flood, `SANDBAGGING_COST_CENTS = 25 000` otherwise | source-verified | Passes; `NO_FLOOD` names the paid enabling args |
| Pre-loss warning | `buildObservation` infra watch lists `floodExposed` and `enablingTool` before the loss | source-verified | Passes (advisory rows), no forecast flood countdown is surfaced beyond the event itself |

## Trace

- **Exposed**: `protect_flood_assets` (operations, `M/A/E`, closed schema `assetId`, `payForSandbags`), `get_structure_status` (operations, `*`).
- **Reachable**: asset ids are validated against structures + machines + infrastructure (`UNKNOWN_ASSET` on bad ids); the storm/flood paths are event-driven, not tool-driven.
- **Executed**: event loop → damage helpers → `applyInfrastructureServiceDerates` → notice append; `protect_flood_assets` → ledger (only when paying) → `protectAssetsFromFlood` stamps.
- **Effective**: persisted `condition`, `resaleValueCents`, `stormDamagePct`, `cause`, `lastStormDamageDay`; flood stamp is consumed by the first exposure night and the event is idempotent per `eventId`.
- **Observable**: `STRUCTURE_STORM_DAMAGE` / `FLOOD_ASSET_DAMAGE` notices carry `writeDownCents` and the recovery tool; `get_structure_status.enablingTool` returns `repair_structure` below 100 and `sell_structure` at 100.
- **Settled**: no direct ledger line for storm/flood; the loss lands in NAV via the recomputed resale.
- **Repeatable**: deterministic from `seed`, `yearIndex`, `day`, `phase` in the event roll.

## Worst-case gap

At `condition === 0` the barn cannot be repaired in the same crop year (F-BMS-02): `applyStructureConstruction` allows one construct gain per structure per **crop year** (`structure.constructYearIndex === clock.yearIndex` guard, verified in-process: second order `applied: false`), and `repair_structure` consumes `constructReady`. Max restoration is +10 (construct) +25 (repair) = 35 points per year.

## Status

- Evidence class: `source-verified` + in-process source evaluation + committed-artifact
- Runtime probe: not performed
- Outcome: **functional** with the recovery throttle noted

