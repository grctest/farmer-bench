# Stage 11 — Cold chain: conditions, decay and decay-to-price

**Gate result:** Exposed ✗ (no flower cooler) · Reachable ✗ · Executed ✗ · Effective ✗ · Observable ✗ · Settled ✗ · Repeatable ✗ → **Not functional** (CF-05).

## Persona

Seed `1`, `standard`, default opening, 365-day horizon. **source-verified** current code; **committed-artifact** intent from `lat.md/crop-operations.md#Hauling and storage`, `lat.md/enterprise-economics.md`. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| A generic nightly storage-decay clock exists for grain, forage and produce | `engine/crop-quality.ts#advanceStoredCropQuality:935-1019` | source-verified | Executed ✓ (generic) |
| Produce branch reads persisted `holdingTempC`/`holdingRhPct` and degrades value/grade | `crop-quality.ts:989-1014`, `#produceHoldingLoss:671` | source-verified | Effective ✓ (generic) |
| A produce holding profile is required for the decay clock to act | `crop-quality.ts#produceHoldingProfileForCrop:637-645`; `catalog/data/grain-handling.json` | source-verified | Reachable ✗ (CF-05) |
| Only `pumpkin` has a produce profile; no flower profile exists | `catalog/data/grain-handling.json` (profile scan) | source-verified | Reachable ✗ (CF-05) |
| `INFRASTRUCTURE_ASSET_KINDS` has no cooler/cold-store kind | `engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS:133-146` | source-verified | **Exposed ✗** (CF-05) |
| `storageCapacityAvailable` is a neutral helper with no bunch caller | `engine/storage-logistics.ts#storageCapacityAvailable:371-376` | source-verified | Effective ✗ |
| Grain-specific spoilage (silo heating, moisture) is live and must not be applied to bunches | `storage-logistics.ts#siloHeatingRisk:603`; `harvest.ts#harvestToInventory:580-587` | source-verified | Guard (generic) |
| No decay-to-price path exists for a flower lot | `market-sale-paths.ts#settledLotPriceCents:123` (no flower lot value) | source-verified | Settled ✗ |

## Full trace

- **Public tool / action + schema.** `manage_storage action:'store'`, `manage_storage action:'withdraw'`, `haul_load` in `tools/registry/storage.ts#storageToolEntries` and `tools/registry/logistics.ts`; schemas at `tools/input-schema-fallbacks.ts:881`.
- **Registration / availability predicate.** `tools/registry.ts:578,714`; storage requires a lot and a structure; no flower lot or flower cooler exists.
- **Handler.** `crop-quality.ts#advanceStoredCropQuality:935` is called from the Night agronomy pass; it branches on `lot.storageQuality.handlingClass` (`:955` forage, `:989` produce, `:1015` grain). A flower bunch would need a produce profile and persisted temperature/RH at cut time — neither exists.
- **Engine mutation.** The produce branch writes `valueCents`, `grade` and `storageLossPct` (`:1008-1013`); no flower lot reaches it.
- **Scheduler / Night caller.** `tick.ts#CANONICAL_SYSTEM_ORDER:26-43` (agronomy slot); `infrastructure-assets.ts#advanceInfrastructureNight:1393` for asset upkeep; no cooler kind.
- **Persisted state and invariants.** `InventoryLotState.storageQuality` validated by `state/invariants.ts:102`; no flower storage quality.
- **Observation / alert.** `buildObservation:2280` discloses storage state for existing lots; no holding-temperature/RH or bunch-decay readout for flowers.
- **Ledger / NAV settlement.** Decayed lot value would flow through `settledLotPriceCents:123`; no flower lot.
- **Exact symbols.** `crop-quality.ts:637,671,935,989`; `grain-handling.json`; `infrastructure-assets.ts:133,1393`; `storage-logistics.ts:371,603`; `harvest.ts:538`; `tick.ts:26`.

## Defects

CF-05 (High): no cooler asset, no bunch capacity and no flower profile means a warm-held bunch lot cannot visibly downgrade — the defining cold-chain mechanic is absent. A hard cooling gate right after cutting is also absent.
