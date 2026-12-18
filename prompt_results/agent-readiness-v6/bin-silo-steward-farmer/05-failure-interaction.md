# Stage 5 — Failure interaction (`inspect_infrastructure_asset`, `repair_infrastructure_asset`)

**Goal:** detect a failed bin/silo asset, see the Night spoilage multiplier and shrink postings, and restore the asset without duplicate repair charges.
**Stage verdict:** **Fully functional.** Both tools are registered, provider-visible, and close the loop from inspection through Night shrink to repair, with once-keyed charging.

## Evidence matrix

| Gate | Public tool / action + schema | Registration / availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state / invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `inspect_infrastructure_asset` (phase `M/A/E`, schema has `asset_id`→`assetId`); `repair_infrastructure_asset` (schema has `asset_id`, plus broad domain schema) | `infrastructureToolEntries` orders 59.92 / 59.93, domain `operations`; no duplicate | `inspectInfrastructureAsset` / `repairInfrastructureAsset` wrappers at `infrastructure.ts:261/301` | asset `failed`, `conditionPct`, repair cost | Night `advanceInfrastructureNight` rolls seeded failures | `extendedSystems.infrastructure.assets`; `assertInfrastructureState` | `INSPECTION_DEFECT`, `NO_REPAIR_NEEDED`, `INSUFFICIENT_CASH` | repair posts cost once | `src/farmbench/tools/registry/infrastructure.ts#inspect_infrastructure_asset`, `#repair_infrastructure_asset`; `src/farmbench/engine/infrastructure-assets.ts#inspectInfrastructureAsset`, `#repairInfrastructureAsset` | source-verified (static schema inspection confirmed `asset_id`) |
| Reachable | inspection requires a non-empty run seed; repair requires an existing asset, cash ≥ repairCostCents, and failed or worn condition | no domain/livestock gate | construct-work-order path can restore without a second cash charge | — | — | asset state | enabling `borrow_operating_line` on insufficient cash | — | `infrastructure.ts:267-412` | source-verified |
| Executed | dispatcher validation then handler; try/catch maps errors to typed codes | — | success returns replacement state; failure keeps original | — | — | — | `UNKNOWN_ID`, `VALIDATION_ERROR` specific | balanced repair post | `infrastructure.ts:288-294`, `405-411` | source-verified |
| Effective | a failed grain_bin/silo raises Night shrink via `failedStorageSpoilageFactor(next, structure.id)` capped at 2× | — | — | Night shrink multiplies `prepMultiplier × failedStorageSpoilageFactor` | `createMarketSystem:630-632` | lot quantity/value shrunk; `storage` loss posted | no explicit failed-bin notice from this path, but `get_infrastructure_status` names the tool | `storage`/`inventory` loss | `src/farmbench/engine/infrastructure-assets.ts#failedStorageSpoilageFactor`; `src/farmbench/engine/market-system.ts:622-682` | source-verified |
| Observable / recoverable | status lists failed assets with `enablingTool: repair_infrastructure_asset`; inspection reports `failed` | — | — | — | — | — | codes specific and non-destructive | — | `infrastructure.ts#get_infrastructure_status` | source-verified |
| Settled / durable | `repairInfrastructureAsset` sets condition to 100 and clears `failed`; the `NO_REPAIR_NEEDED` guard prevents a second charge | — | — | — | — | asset state persists | — | one repair charge | `infrastructure.ts:377-395` | source-verified |
| Repeatable / economical | repeated `repair_infrastructure_asset` returns `PRECONDITION_FAILED: NO_REPAIR_NEEDED`; construct-order path posts `costCents: 0` and restores via work order | — | — | — | — | — | — | no duplicate charge | `infrastructure.ts:316-376`, `377-383` | source-verified |

## Full trace

- `inspect_infrastructure_asset` requires `context.seed` and calls `inspectInfrastructureAsset`; result code `INSPECTION_DEFECT` when a condition/overdue-driven failure rolls, else `OK`. **source-verified.**
- `repair_infrastructure_asset` supports two routes: a completed `construct` work order bound to the asset (restores through `applyInfrastructureConstruction`, `costCents: 0`), or a cash repair via `repairInfrastructureAsset` with an explicit `NO_REPAIR_NEEDED` guard and cash check. **source-verified.**
- At Night, `failedStorageSpoilageFactor(next, lot.storageStructureId)` resolves the structure's linked `grain_bin`/`silo`/`flower_cooler` asset and returns `min(2, 1 + FAILED_BIN_SPOILAGE_STEP)` when failed; it multiplies the prep multiplier in the single `grainNightShrinkLoss` call. **source-verified.**
- `store_grain` refuses to place grain into a failed bin (`STRUCTURE_FAILED`) before any state change, naming `repair_infrastructure_asset`. **source-verified.**
- No finding is raised against this stage; it is fully wired through the public surface. No dispatcher probe was run; "fully functional" is a source-derived classification, not a runtime claim.

## Findings touched

None. See [findings-and-fixes.md](findings-and-fixes.md).
