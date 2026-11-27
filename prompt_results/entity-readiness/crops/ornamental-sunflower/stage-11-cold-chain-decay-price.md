# Stage 11 — Cold chain: conditions, decay and decay-to-price

**Gate result:** Exposed ✗ · Reachable ✗ · Executed ✗ · Effective ✗ · Observable ✗ · Settled ✗ · Repeatable ✗ → **Not functional** (SF-08, SF-09).

## Persona

Seed `1`, `standard`, default opening, 365-day horizon. **source-verified** current code; **committed-artifact** intent from `lat.md/crop-operations.md#Hauling and storage`. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| Nightly storage decay exists for grain, forage and produce | `crop-quality.ts#advanceStoredCropQuality:935-1019` | source-verified | Executed ✓ (generic) |
| Produce branch uses persisted temperature/RH to decay value and grade | `crop-quality.ts:989-1014`, `#produceHoldingLoss:671` | source-verified | Effective ✓ (generic) |
| A produce profile is required; only `pumpkin` has one | `crop-quality.ts#produceHoldingProfileForCrop:637-645`; `catalog/data/grain-handling.json` | source-verified | Reachable ✗ (SF-08) |
| No cooler infrastructure kind | `infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS:133-146` | source-verified | **Exposed ✗** (SF-08) |
| Oilseed `siloHeatingRisk`/8–10% seed moisture must not apply to stems | `storage-logistics.ts#siloHeatingRisk:603`; `catalog/data/crops/sunflower.json` flags | source-verified | Guard needed (SF-09) |
| `storageCapacityAvailable` is a neutral helper with no bunch caller | `storage-logistics.ts#storageCapacityAvailable:371-376` | source-verified | Effective ✗ |
| No decay-to-price path for a stem lot | `market-sale-paths.ts#settledLotPriceCents:123` | source-verified | Settled ✗ |

## Full trace

- **Public tool / action + schema.** `manage_storage action:'store'|'withdraw'`, `haul_load` in `tools/registry/storage.ts`/`logistics.ts`; schemas at `tools/input-schema-fallbacks.ts:881`.
- **Registration / availability predicate.** `registry.ts:578,714`; storage needs a lot and a structure; no stem lot or cooler exists.
- **Handler.** `crop-quality.ts#advanceStoredCropQuality:935` Night branch on `storageQuality.handlingClass` (`:955,989,1015`); a stem lot needs a produce profile and temperature/RH stamps — absent.
- **Engine mutation.** Produce branch writes `valueCents`/`grade`/`storageLossPct` (`:1008-1013`); no stem lot reaches it.
- **Scheduler / Night caller.** `tick.ts:26-43`; `infrastructure-assets.ts#advanceInfrastructureNight:1393` for known asset kinds.
- **Persisted state and invariants.** `InventoryLotState.storageQuality` validated at `state/invariants.ts:102`; no stem storage state.
- **Observation / alert.** `buildObservation:2280` shows storage for known lots; no holding-condition readout for stems.
- **Ledger / NAV settlement.** Decayed value would flow through `settledLotPriceCents:123`; no stem lot.
- **Exact symbols.** `crop-quality.ts:637,671,935,989`; `grain-handling.json`; `infrastructure-assets.ts:133,1393`; `storage-logistics.ts:371,603`.

## Defects

SF-08 (High): no flower cooler or stem-decay caller. SF-09 (High): an explicit guard must keep oilseed silo-heating/moisture logic off stem lots.
