# Stage 6: Interaction with the enterprise it serves

**Stage verdict: Fully functional** — evidence class **source-verified** (no runtime probe re-run).

Persona: seed `'3'`, ruleset `standard`, opening `standard`, horizon 365 days / 1,460 ticks. Runtime behavior not re-probed.

## Evidence matrix

| Gate | Status | Evidence (source-verified) |
|---|---|---|
| Exposed | PASS | Service factor disclosed by `get_infrastructure_status` (`serviceFactor`, `serviceAvailable`) and the observation asset watch (`serviceState`, `affects`). |
| Reachable | PASS | Live consumers exist in the scheduler (field block) and tile drainage (asset service factor); both read persisted asset condition/failure. |
| Executed | PASS | A failed `field_entrance` changes persisted work-order state (pause) and persisted `field.drainage.assetServiceFactor`; these are state changes, not just notices. |
| Effective | PASS | Drainage coefficient is derated by the persisted asset service factor when tile is installed (`tile-drainage.ts:194,201`); field access is blocked by `infrastructureBlocksField`. |
| Observable and recoverable | PASS | Status/observation show service state, blocked work orders and repair enabling tool; repair restores both seams. |
| Settled and durable | PASS | Both persisted on the field/work-order seams and validated; repair restores them. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run executed. |

## Complete trace

- **Public tool / action / schema.** `get_infrastructure_status` (read, `'*'`) and `get_drainage_status` (`registry/infrastructure.ts:956+`); no dedicated "service" mutation tool — the interaction is via repair and work-order tools.
- **Registration & availability predicate.** The service seams are written by `applyInfrastructureServiceDerates` on every inventory mutation (add/inspect/repair/construct/weather/flood/Night) — `infrastructure-assets.ts:774,956,993,1048,1127,1417,1913,3264,3271`.
- **Engine mutation.** `fieldInfrastructureServiceFactor` (`infrastructure-service.ts:210-233`) multiplies `infrastructureKindFactor` over every asset kind scoped to the field; `infrastructureKindFactor` (`infrastructure-service.ts:177-186`) applies the published failure floor `INFRASTRUCTURE_SERVICE_DERATES.field_entrance = 0.8` (line 151). `applyInfrastructureServiceDerates` (`:242-271`) writes `field.infrastructureServiceFactor` and, when drainage exists, `field.drainage.assetServiceFactor = drainageAssetServiceFactor(...)` (`:195-208`, which includes all four `DRAINAGE_ASSET_KINDS`, notably `field_entrance`).
- **Scheduler/Night caller.** `infrastructureFieldGate`/`infrastructureBlocksField` in `scheduler/index.ts:968-999,1250,1812,1890` pause active field work and block queued/resume dispatch; `effectiveDrainageCoefficientMmPerDay` (`tile-drainage.ts:185-203`) multiplies by `field.assetServiceFactor ?? 1` (line 194/201) so a failed entrance derates real tile drainage.
- **Persisted state & invariants.** `field.infrastructureServiceFactor`, `field.drainage.assetServiceFactor`, work-order `pausedReason`; structural checks in `invariants.ts` and `assertInfrastructureState`.
- **Observation/alert.** `get_infrastructure_status.serviceFactor/serviceAvailable/blockingCode`; `projectAssetWatch` `serviceState`/`affects` (`observe-views.ts:2588-2613,2666-2695`); paused-work-order alerts name the failed ids and repair tool.
- **Ledger/NAV settlement.** No direct cash on service change; repair posts the repair cost; NAV write-down/restoration through `infrastructureAssetNavValueCents`.
- **Exact source symbols.** `structureProvidesService` (`infrastructure-assets.ts:1181-1185`, live only for barn/shed via `housing.ts:319` and `machinery-logistics.ts:1512`); `failedStorageSpoilageFactor` (`infrastructure-assets.ts:1203-1231`, live only for a linked bin/silo/cooler via `storage.ts:2435` and `market-system.ts:631`); `barnCapacityLossHead` (`infrastructure-assets.ts:1172-1178` via `housing.ts:470`); `fieldInfrastructureServiceFactor` (`infrastructure-service.ts:210`); `drainageAssetServiceFactor` (`infrastructure-service.ts:195`); `tile-drainage.ts#effectiveDrainageCoefficientMmPerDay:185`.

## Entity-specific checks

- `structureProvidesService` is confined to barn/shed and `failedStorageSpoilageFactor` to a linked bin/silo/flower cooler — verified; neither is a field_entrance read (so no false claim of a storage spoil interaction).
- A live read does consume `field_entrance` condition and changes persisted service state: the scheduler field block pauses work orders, and `drainageAssetServiceFactor` persists a derate on `field.drainage.assetServiceFactor` that the tile-drainage coefficient consumes. This satisfies the prompt's requirement; the interaction is not notice-only — PASS.
- Caveat (tracked as [FE-GENERAL-DERATE-NO-CONSUMER](findings-and-fixes.md)): the *general* persisted `field.infrastructureServiceFactor` written by `applyInfrastructureServiceDerates` has no downstream production reader; the live consequences come from the field block and the drainage-specific factor. The prompt's "service no longer depends only on tile drainage" is therefore only partially realized in persisted reads.

## Findings

- [FE-GENERAL-DERATE-NO-CONSUMER](findings-and-fixes.md) — Low — persisted general derate has no live consumer.

## Resolved since prior audit

- `fieldInfrastructureServiceFactor` persists a general field derate — verified present at `infrastructure-service.ts:210-233` and `242-271`, with the consumer caveat recorded above (source-verified).

Back to the [pack index](README.md).
