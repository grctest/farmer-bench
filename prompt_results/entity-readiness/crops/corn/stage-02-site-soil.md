# Stage 2 — Site and soil: best and worst ground

Persona: seed `3`, ruleset `standard`, opening `standard`, horizon 365 d. Runtime not re-probed.

**Stage verdict: Fully functional (technical, source-verified).** Soil-class, pH,
trafficability, compaction, stone, drainage, frost/hail microclimate and rotation memory
all reach the corn quality channel and are published to the agent.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Texture drives field capacity / wilting point / infiltration / conductivity | S | `engine/soil.ts#fieldCapacityMmForTexture`, `#wiltingPointMmForTexture`, `#infiltrationCapacityMm`, `#hydraulicConductivityMmPerHour`; cited `lat.md/crops.md:11` |
| `phQualityFactor` reaches persisted crop quality | S | `engine/soil.ts#phQualityFactor:687`; `engine/agronomy.ts:1301-1303` |
| `isTrafficable` / `soilTrafficabilityReason` gate field work and are shown | S | `engine/soil.ts#isTrafficable`, `#soilTrafficabilityReason`; `tools/registry/observability.ts:253,269` |
| Compaction, stone load, drainage/tile, elevation/rain/hail shown pre-commit | S | `tools/registry/observability.ts:266-300` |
| Continuous-corn penalty 5/10/15% via `consecutiveCornSeasons` → `continuousCornYieldFactor` | S | `engine/yield.ts#consecutiveCornSeasons:46`, `#continuousCornYieldFactor:295`, `#rotationYieldFactor:66-67` |
| Legume N credit from soybean/alfalfa/cover crop | S | `engine/crop-zones.ts#legumeNCreditForCrop:981`; `engine/crop-zones.ts` live rotation path |
| Sensitive-neighbour / downwind apiary avoidance | S | `engine/weather.ts#driftSetbackDistanceM`, `#driftDepositionFactor`; `engine/crop-completion.ts:1090-1107` (bee hazard) |

## Full trace

- **Public tool / action + schema.** `get_field_status` (observe, `*`, paginated
  `field_ids[]`, `include_zones`) `tools/registry/observability.ts:182-376`; `get_zone_detail`
  adds per-zone soil/stand at `:378`. `set_tillage_system` is `field_work`; spray/burn
  planning uses `create_work_order`/`activate_work_order` in
  `tools/registry-work-orders.ts` and `tools/work-order-label-checks.ts`. Schemas are
  projected by `tools/registry.ts#exportToolSchemas:586`; snake_case aliases normalized by
  `tools/registry-types.ts#normalizeToolArgKeys:276`.
- **Registration / availability predicate.** `TOOL_REGISTRY` (`registry.ts:380`) holds one
  entry per name (uniqueness asserted `:432`). All observation tools are `phase:'*'` with
  no prerequisite → reachable from opening state via `availableToolsForState:498`.
- **Handler.** `getFieldStatus.invoke` reads persisted `field.soil` and `field.cropStand`
  (`observability.ts:222-362`). Work-order handlers resolve field id and check
  `isTrafficable` before booking (`tools/registry-work-orders.ts:203-210` for tillage;
  `engine/scheduler/machine-capability.ts:56` for header scope).
- **Engine mutation.** Soil state is created once by `engine/soil.ts#createSoil` and moved
  by `#updateSoilWithFlux`, `#applyNutrients:636`, `#applyLime:672`,
  `#dailyDenitrificationLossKgHa:841`, `#nutrientMassBalance:899`. `createAgronomySystem`
  folds `phQualityFactor(cropNutrients.soil.ph)` and rotation quality into
  `managementQuality`/`nutrientQuality` (`agronomy.ts:1301-1317`) — the persisted channel
  that later prices yield and grade.
- **Scheduler / Night caller.** `engine/tick.ts#runTick:80` runs the agronomy system each
  tick; Night passes update soil water/denitrification and stored quality
  (`agronomy.ts:1363-1366`). Work orders that force untrafficable ground use
  `WorkOrderEffectData.trafficOverride`, priced with mud wear/fuel in
  `engine/scheduler/work-orders.ts` (see `lat.md/scheduler.md:11`).
- **Persisted state + invariants.** `FieldState.soil`, `soilClass`, `compaction`,
  `stoneLoad`, `fieldHistory` (`engine/state/field-state.ts`); invariants in
  `engine/state/invariants.ts#assertStateInvariants:89` and
  `invariants-extra.ts#assertTillageSystem:1443` (no-till refuses `till`).
- **Observation / alert.** `trafficabilityReason`, `crustLossPct`, `hailDamagePct`,
  `frostDamagePct`, `floweringHotDays`, `fieldHistory` (last 4 seasons) at
  `observability.ts:269-324`. Downwind spray risk is priced via the bee-hazard path at
  `crop-completion.ts:1090-1107`; label buffers via
  `tools/work-order-label-checks.ts#checkZoneSprayBlocks`.
- **Ledger / NAV settlement.** Soil N/P/K/compaction/stone carry auditable signed
  adjustments in `engine/scoring.ts#scoreFarmRun:813` (see `lat.md/CHANGELOG` v2 note);
  yield/quality settlement consumes the persisted channels at
  `engine/crop-completion.ts#harvestSettlement` and `engine/yield.ts#harvestedYield`.
- **Exact symbols.** `soil.ts:687,636,672,841,899`; `yield.ts:46,66,295`;
  `crop-zones.ts:981`; `agronomy.ts:1301-1317`; `observability.ts:253-324`;
  `state/invariants-extra.ts:1443`.

## Gate assessment

Exposed ✓ · Reachable ✓ · Executed ✓ · Effective ✓ (soil truth, not caller labels, feeds
quality) · Observable+recoverable ✓ · Settled+durable ✓ (field history survives ticks and
year boundary) · Repeatable+economical — not runtime-probed.
