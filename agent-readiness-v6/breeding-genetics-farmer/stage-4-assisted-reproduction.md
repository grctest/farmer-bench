# Stage 4 — Assisted reproduction

## Stage verdict

Partially functional. Sync protocols, timed AI and embryo transfer are registered with breedable/open-herd prerequisites, seeded success, fees and a live Night caller; embryo transfer records no donor genotype/genetic link (source-verified; runtime not re-probed).

## Scope

Verify `schedule_sync_protocol`, `transfer_embryo` and `manage_livestock action=breed method=ai`: protocol IDs, breedable/open-herd prerequisites, costs, donor/recipient compatibility, seeded success, pending AI resolution and duplicate protocol/transfer records.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `schedule_sync_protocol`/`transfer_embryo`/`get_advanced_reproduction_status` in `src/farmbench/tools/registry/advanced-reproduction.ts#advancedReproductionToolEntries`. | source-verified |
| Provider schema / fallback / aliases | `protocolId`, `donorHerdId`, `recipientHerdId`, `semenSku` keys. | source-verified |
| Dispatcher validation | `validateToolArgs` → `invokeTool`; livestock-only availability. | source-verified |
| Handler | `advancedReproductionToolEntries` invokes. | source-verified |
| Engine mutation | `src/farmbench/engine/advanced-reproduction.ts#scheduleSyncProtocol`, `#transferEmbryo` (:271-324), `#advanceReproductionNight`; `src/farmbench/engine/livestock-ration.ts#conceptionProbability`; `breedable` includes feedlot at :99-105. | source-verified |
| Scheduler / Night caller | `advanceReproductionNight` resolves pending AI/protocols on Night. | source-verified |
| Persisted state / invariants | Protocol/transfer records with unique ids; `assertStateInvariants`. | source-verified |
| Observation | `get_advanced_reproduction_status`, pending-AI notices. | source-verified |
| Ledger / NAV / scoring | Protocol/transfer/AI fees via `postLedgerEntry`. | source-verified |

## Positive path

The agent books a sync protocol, resolves timed AI with a favorable heat factor, and transfers an embryo from a compatible donor to an open recipient; fees post and records persist once.

## Negative / guard path

A non-breedable or same-herd donor/recipient is rejected; duplicate protocol/transfer ids are rejected. The recipient pregnancy carries no donor genotype (BG-07).

## Citations

`src/farmbench/tools/registry/advanced-reproduction.ts#advancedReproductionToolEntries`; `src/farmbench/engine/advanced-reproduction.ts#scheduleSyncProtocol`, `#transferEmbryo` (:271-324), `#advanceReproductionNight`, `breedable` (:99).

## Stage findings

- **BG-07 — Medium — still-open:** no donor genotype/genetic accounting in embryo transfer; see findings-and-fixes.md.
- Earlier feedlot exclusion (BG-11) is closed in current source (source-verified).
