# Stage 7: Storm, flood and weather damage

**Stage verdict: Fully functional** — evidence class **source-verified** (no runtime probe was performed).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | damage applied by the events Night system; protection tool `protect_flood_assets` registered once |
| Reachable | PASS | triggered hazard events with non-zero annual probability; `protect_flood_assets` admits infrastructure ids |
| Executed | PASS | `events.ts` passes all infrastructure asset ids (including pump) to the damage authority |
| Effective | PASS | pump condition falls by the capped percentage, feeds the same service/NAV gates; no parallel book |
| Observable and recoverable | PASS | `STRUCTURE_STORM_DAMAGE` / `FLOOD_ASSET_DAMAGE` notices name ids and repair/protection tools; repair restores |
| Settled and durable | PASS | condition and per-event stamps persisted; one NAV pricer; flood protection consumed once |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run was executed |

## Complete trace

- **Public tool / action + schema:** `protect_flood_assets` (`phase:'M/A/E'`, closed `inputSchema` with `assetId`, `payForSandbags`; alias `asset_id` expanded) in `src/farmbench/tools/registry/infrastructure.ts#...` (lines 842–952).
- **Availability predicate:** requires a non-empty asset-id list; ids must be known machines/structures/infrastructure assets; a flood window or `payForSandbags: true` is required, else `NO_FLOOD` with `enablingArgs`.
- **Handler:** validates ids against `state.extendedSystems.infrastructure.assets`, optionally posts `SANDBAGGING_COST_CENTS = 25,000c`, calls `protectAssetsFromFlood`, and echoes `protectedInfrastructureAssetIds`.
- **Engine mutation:** `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage` (lines 1307–1447) caps storm damage at `MAX_STORM_STRUCTURE_DAMAGE_PCT = 40`, applies it to targeted/field-exposed assets when `assetIds` names them, records `stormDamagePct`, stamps `lastStormDamageEventId`, and promotes condition ≤20 to `failed` via `failedAssetStamp`; `#applyFloodAssetExposure` (lines 1742–1950) caps unprotected exposure at `MAX_FLOOD_EXPOSURE_DAMAGE_PCT = 15` (+ bounded runoff bonus), stamps `lastFloodDamageEventId`, and re-derives service derates.
- **Scheduler/Night caller:** `src/farmbench/engine/events.ts#...` (lines 1177–1202) builds `exposedInfrastructureAssetIds` from the inventory and calls `applyStructureWeatherDamage` for every event in `STORM_DAMAGE_EVENT_IDS ∪ STRUCTURE_DAMAGE_EVENT_IDS = ['fire','hail','derecho','blizzard','winter_storm']`; the Night tail (lines 1216–1222) calls `applyFloodAssetExposure` for an overdue flood incident.
- **Persisted state and invariants:** `stormDamagePct`, `lastStormDamageEventId`, `lastFloodDamageEventId`, `floodProtected*` on the asset; invariant hub validates the inventory.
- **Observation/alert:** notices `STRUCTURE_STORM_DAMAGE` (with write-down and repair hint) and `FLOOD_ASSET_DAMAGE` (with `protect_flood_assets` hint); `get_structure_status`/`get_infrastructure_status` show condition and damage.
- **Ledger/NAV settlement:** storm write-down is owned by the condition change priced once by `infrastructureAssetNavValueCents` (Stage 9); sandbagging posts a single flat ledger entry.
- **Exact source symbols:** `applyStructureWeatherDamage`, `STRUCTURE_DAMAGE_EVENT_IDS`, `MAX_STORM_STRUCTURE_DAMAGE_PCT`, `MAX_FLOOD_EXPOSURE_DAMAGE_PCT`, `applyFloodAssetExposure`, `protectAssetsFromFlood`, `failedAssetStamp`.
- **Evidence class:** source-verified.

## Entity-specific checks

- A damaged pump reduces the same `conditionPct` read by `infrastructureKindFactor`, `waterSystemStatus`, `failedInfrastructureKinds` and the NAV pricer — there is no parallel damage book.
- Flood protection is priced, horizon-bounded and echoed; an unknown asset id is rejected before any stamp or charge.
- Per-event ids prevent double-charging the same storm/flood to one pump.

## Findings

- No stage-specific finding. See [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](../README.md).
