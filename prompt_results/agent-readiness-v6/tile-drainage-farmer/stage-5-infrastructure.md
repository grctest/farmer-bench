# Stage 5: Infrastructure — tile-drainage-farmer

## Stage verdict

Partially functional (source-verified).

## Scope

`register_infrastructure_asset`, `inspect_infrastructure_asset`, `repair_infrastructure_asset` for ditches, culverts, lanes and entrances, including seeded Night failures and field-work blocking.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry | Single `infrastructure` group with register/inspect/repair entries | source-verified |
| Catalogue | `INFRASTRUCTURE_ASSET_KINDS` fixes the closed kinds | source-verified |
| Seeded failures | `advanceInfrastructureNight` rolls condition damage from state and clock | source-verified |
| Night caller | `runNightAutomations` invokes the infrastructure Night pass | source-verified |
| Field blocking | `infrastructureBlocksField` gates field work on asset state | source-verified |
| Repair | Engine-derived cost and condition restoration; inspection stamps dues | source-verified |
| Invariants | `assertInfrastructureState` enforces unique ids and bounded condition | source-verified |
| NAV | `infrastructureAssetNavValueCents` prices registered assets once in both bases | source-verified |

## Positive path

A registered ditch fails at Night, blocks field work, and an inspection plus repair restores service with one ledger posting.

## Negative / guard path

An unregistered or healthy asset is neutral; duplicate ids are rejected by invariants. No new defect found here beyond the general observability gap.

## Exact source citations

- src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries
- src/farmbench/engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS#infrastructureBlocksField#advanceInfrastructureNight#assertInfrastructureState
- src/farmbench/engine/automation.ts#runNightAutomations
- src/farmbench/engine/scoring-nav-helpers.ts#infrastructureAssetNavValueCents

## Evidence labels

**source-verified** for all rows. No **runtime-probed** claim.

## Stage-specific findings

None open at this stage.
