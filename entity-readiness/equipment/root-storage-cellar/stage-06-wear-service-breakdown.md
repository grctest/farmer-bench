# Stage 6 — Wear, service and breakdown

Verdict: **Partially functional.** The cellar is a `StructureState` whose condition and resale value fall under storm/flood events and are observable, and a night inspection notice path exists for separate infrastructure assets. The specific claim that a failed store spoils its roots faster is not wired for root cellars.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Storm event damages all exposed structures' condition and resale, sets stormDamagePct/cause | `src/farmbench/engine/infrastructure-assets.ts:343-429`; caller `src/farmbench/engine/events.ts:608-616` | source-verified |
| Flood exposure damages unprotected structures at Night | `infrastructure-assets.ts:466-537`; caller `events.ts:617-636` | source-verified |
| `failedStorageSpoilageFactor` counts only failed `grain_bin`/`silo` infrastructure assets | `infrastructure-assets.ts:290-311` (`INFRASTRUCTURE_ASSET_KINDS:41-54` omits root cellars) | source-verified |
| Market Night shrink multiplies by that factor for stored root lots | `src/farmbench/engine/market-system.ts:306-308` | source-verified |
| Structure condition is ignored by the night shrink formula | `src/farmbench/engine/drying.ts:236-257`; `market-system.ts:303-331` | source-verified |
| Structure status exposes condition, storm damage, flood protection and enabling tool | `src/farmbench/tools/registry/infrastructure.ts:222-247` | source-verified |
| Infrastructure night inspection notices exist for `extendedSystems.infrastructure.assets` only | `infrastructure-assets.ts:641-725` | source-verified |

## Full trace

- **Public tool / action + exact schema.** `get_structure_status` (`infrastructure.ts:222`, phase `*`, read-only), `protect_flood_assets` (`infrastructure.ts:540`, `assetId` schema-admitted), `repair_structure` (`machinery-repair.ts:300`, `structureId`/`conditionGain` not schema-admitted — see stage 7).
- **Registration / availability predicate.** All registered once; no placeholder; phase M/A/E (`get_structure_status` `*`).
- **Handler.** `applyStructureWeatherDamage` clamps severity, computes `damagePct ≤ 40`, reduces condition and resale from `fullResaleValueCents` basis, writes `stormDamagePct`, `lastStormDamageDay`, `cause`, `floodProtected:false`, and emits `STRUCTURE_STORM_DAMAGE` notice (`:358-428`).
- **Engine mutation.** `state.structures` updated by the events system each tick for storm event ids `fire/hail/derecho/blizzard/winter_storm` (`events.ts:608-616`); flood damage at Night when an overdue flood incident is open (`:617-636`).
- **Scheduler / Night caller.** Events tick system in `runTick` canonical order (`engine/tick.ts:26,80`). `advanceInfrastructureNight` emits `INFRASTRUCTURE_FAILED`/`INFRASTRUCTURE_INSPECTION_DUE` notices for the separate infrastructure seam only (`infrastructure-assets.ts:641-725`).
- **Persisted state + invariants.** `StructureState.condition`, `resaleValueCents`, `fullResaleValueCents`, `stormDamagePct`, `cause`, `floodProtected` (module augmentation in `engine/storage-logistics.ts:21-27`); structure condition bounded by `src/farmbench/engine/state/invariants-extra.ts:664`.
- **Observation / alert.** `STRUCTURE_STORM_DAMAGE`, `FLOOD_ASSET_DAMAGE` notices name `repair_structure` / `protect_flood_assets`; `get_structure_status` is the durable read.
- **Ledger / NAV settlement.** Write-down is embodied in `resaleValueCents`; scoring adds `structureNavBasisCents` and a signed condition write-down (`engine/scoring.ts:259-281,315-319,465-468`), so damage reaches NAV once. No cash entry at damage time.
- **Exact source symbols.** `engine/infrastructure-assets.ts#applyStructureWeatherDamage`, `#applyFloodAssetExposure`, `#failedStorageSpoilageFactor`, `#advanceInfrastructureNight`; `engine/events.ts` storm/flood caller; `engine/market-system.ts` prepMultiplier site; `tools/registry/infrastructure.ts#get_structure_status`.

## Gaps

- **RSC-05 (High):** a root cellar is not a `grain_bin`/`silo` infrastructure asset, so a failed or low-condition cellar does **not** raise `failedStorageSpoilageFactor`; market-system passes the cellar structure into `binPrepSpoilageMultiplier` (which only reads prep dates) and ignores `condition`. Fix: derive a root-structure condition factor (e.g. `1 + (100-condition)/100`) and multiply root-lot nightly loss by it.
- No repair-claim double-post path exists for root cellars beyond the `repair_structure` full-condition guard (stage 7).
