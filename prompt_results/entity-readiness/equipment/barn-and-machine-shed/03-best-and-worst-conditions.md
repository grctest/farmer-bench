# Stage 3 — Best and worst conditions

**Verdict: Partially functional**
Seed `barn-shed-audit-2026` (recorded, not executed) · ruleset `realism_v1` · horizon 365 days · evidence class: **source-verified** unless noted.

## Claim → symbol → evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Best = sound/dry barn + clean level enclosed shed; worst = storm-torn roof, flood, overstock, outside wet freeze | `infrastructure-assets.ts#applyStructureWeatherDamage`, `#applyFloodAssetExposure`, `#barnCapacityLossHead`; `machinery-system.ts#applyMachineColdExposure` | source-verified | modeled |
| `applyStructureWeatherDamage` and `protectAssetsFromFlood` have live callers | `src/farmbench/engine/events.ts` 1189–1195; `src/farmbench/tools/registry/infrastructure.ts` 938 | source-verified | pass |
| Storm damage capped at 40% per event | `MAX_STORM_STRUCTURE_DAMAGE_PCT = 40` (`infrastructure-assets.ts` 123), applied at 1329–1334 | source-verified | pass |
| Flood base exposure capped at 15% | `MAX_FLOOD_EXPOSURE_DAMAGE_PCT = 15` (126), applied at 1753–1758 | source-verified | pass |
| Failed capacity actually removes 20 head of housing | `housing.ts` 472–477 (move-time only) | source-verified | partial |
| `buildObservation` publishes condition, storm/flood exposure and next enabling tool | `get_structure_status` (`infrastructure.ts` 481–502); `projectInfrastructureView` (`observe-views.ts` 2822–2841); `projectAssetWatch` (2565–2588) | source-verified | pass |
| A building weathers differently when sound vs storm-broken | `applyStructureConditionWrite` recomputes resale; `scoring.ts#structureWriteDownCents` prices the write-down | source-verified | pass |
| Storm exposure is scoped to exposed structures | `events.ts` 1189–1195 passes no `structureIds`/`fieldId`; `applyStructureWeatherDamage` 1335–1347 then targets *all* structures | source-verified | fail → BS-STRUCTURE-STORM-SCOPE |

## Complete end-to-end trace

- **Public tool / action and schema.** No direct weather-damage tool exists; damage is event-driven. Mitigations are public: `protect_flood_assets` (an `infrastructure` entry whose handler is at `infrastructure.ts` 880–950; accepts asset ids and `payForSandbags`), `repair_structure` (`machinery-repair.ts` 499–647), `lay_up_machine` and `draw_machine_from_layup`. `get_structure_status` is the read tool.
- **Registration and availability predicate.** `protect_flood_assets`, `get_structure_status` are registered through `infrastructureToolEntries` (imported at `registry.ts` line 180); repair and lay-up through `machineryToolEntries`. All are provider-visible and phase-appropriate (`M/A/E`, status `*`).
- **Handler.** `protect_flood_assets` validates every id against `state.structures`, machinery ids and infrastructure ids (`infrastructure.ts` 880–891), requires an active/forecast flood or a priced sandbag opt-in (`NO_FLOOD` code, 892–909), then calls `protectAssetsFromFlood` (938).
- **Engine mutation.** `applyStructureWeatherDamage` clamps severity to [0,1], computes `damagePct = round(min(40, severity*40))`, writes condition through `applyStructureConditionWrite`, accumulates `stormDamagePct`, emits `STRUCTURE_STORM_DAMAGE` notice (`infrastructure-assets.ts` 1307–1447). `applyFloodAssetExposure` charges up to 15% (plus a bounded field-runoff bonus that is 0 for `barn`/`machine_shed` because their ids/names carry no field id) and consumes protection stamps (`infrastructure-assets.ts` 1742–1948).
- **Scheduler / Night caller.** The `events` TickSystem runs after `clock`/`climate` in `CANONICAL_SYSTEM_ORDER` (`src/farmbench/engine/tick.ts` 26–43) and calls damage passes at `events.ts` 1189–1223; flood exposure fires only when a flood event is active and an open flood incident exists.
- **Persisted state and invariants.** Condition, `stormDamagePct`, `cause`, `floodProtected*` are persisted on `state.structures` (augmented in `storage-logistics.ts` 53–65); `assertConditions` bounds condition 0–100 (`invariants-extra.ts` 890–896); `assertStateInvariants` runs at every tick and post-invoke (`tick.ts` 116–118, `dispatcher.ts` 1620).
- **Observation / alert.** `STRUCTURE_STORM_DAMAGE`, `NO_COVERED_SHED`, `NOT_REQUESTED` and flood notices carry enabling tools; `get_structure_status` publishes `stormDamagePct = min(100-condition, structure.stormDamagePct ?? 0)`, `floodProtected`, `cause` and `enablingTool: repair_structure`.
- **Ledger / NAV settlement.** Damage itself is a write-down of `resaleValueCents` and a NAV quality adjustment (`scoring.ts#structureWriteDownCents`), not a cash posting; protection and repair post cash once each.
- **Evidence class.** **source-verified** for all paths; no runtime probe.

## Notes

The "worst" state is reachable in source: two storms (each ≤40) take a condition-70 barn to ≤20 (the failure threshold `STRUCTURE_FAILED_CONDITION_PCT = 20` in `infrastructure-service.ts` 27), at which point `barnCapacityLossHead` counts it and `machineStormSheltered`/`layUpCoverActive` stop granting shed cover. However, the event caller supplies no structure scoping and structures have no per-event dedup (only infrastructure assets use `lastStormDamageEventId`), so a single storm event damages *every* structure on the farm. See BS-STRUCTURE-STORM-SCOPE.
