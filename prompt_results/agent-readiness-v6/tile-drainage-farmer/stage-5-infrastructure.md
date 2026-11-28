# Stage 5: Infrastructure — tile-drainage-farmer

## Stage verdict

Fully functional (source-verified).

## Scope

`register_infrastructure_asset`, `inspect_infrastructure_asset`, `repair_infrastructure_asset` for ditches, culverts, lanes and entrances, including seeded Night failures and field-work blocking.

## Evidence matrix

| Gate | Current source | Evidence |
|---|---|---|
| Exposed | Single infrastructure registrations | source-verified |
| Reachable | Field-work/operations domains | source-verified |
| Executed | Real handlers register/inspect/repair assets | source-verified |
| Effective | `infrastructureBlocksField` gates field work; `advanceInfrastructureNight` seeds failures | source-verified |
| Observable | `get_infrastructure_status` and notices disclose condition/inspection dues | source-verified |
| Settled | Repair cash/ledger posts | source-verified |
| Repeatable | Unique asset ids; repeated inspection/repair | source-verified |

## Positive path

An agent registers a ditch, inspects it, sees a seeded Night failure notice and repairs it, unblocking field work.

## Negative / guard path

Unqualified repair or unknown asset returns a specific code; invariants via `assertInfrastructureState`.

## Exact source citations

- src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries (register/inspect/repair/get status)
- src/farmbench/engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS#infrastructureBlocksField#advanceInfrastructureNight#assertInfrastructureState
- src/farmbench/engine/automation.ts#runNightAutomations; src/farmbench/engine/scheduler/index.ts#runScheduler

## Evidence labels

**source-verified** throughout; no **runtime-probed** claim.
