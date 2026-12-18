# Stage 6: Interaction with the enterprise it serves

**Stage verdict: Partially functional (source-verified).** A live drainage service consumer exists and changes persisted state; the separate general field derate is dead persisted state (finding DI-GENERAL-DERATE-DEAD). No runtime probe was performed.

## Persona / frame

Seed `ditch-audit-1`, ruleset `standard`, opening `standard`, horizon 365 days. Interaction tested: does the ditch's condition change a persisted service/production variable, not merely publish a notice?

## Evidence matrix

| Gate | Status | Evidence (source-verified) |
|---|---|---|
| Exposed | PASS | `drainageAssetServiceFactor` / `fieldInfrastructureServiceFactor` are exported helpers; service factor visible in status. |
| Reachable | PASS | Every inventory mutation calls `applyInfrastructureServiceDerates`; no hidden precondition. |
| Executed | PASS | Service derate is written to `field.drainage.assetServiceFactor` and read by the drainage coefficient on each soil/agronomy tick. |
| Effective | PARTIAL | **Drainage-kind factor is live** (tile-drained fields); the **general `field.infrastructureServiceFactor` has no live reader** (DI-GENERAL-DERATE-DEAD). |
| Observable and recoverable | PASS | Status publishes `serviceFactor`/`serviceAvailable`; repair restores factor 1. |
| Settled and durable | PASS | Derate persists on the field; invariant validated. |
| Repeatable and economical | Not re-probed | No fixed-seed run executed. |

## Complete trace

- **Public tool / action + schema.** No standalone "service" tool; service is a persisted field seam read by production. `get_infrastructure_status` exposes `serviceFactor: infrastructureKindFactor(...)` and `serviceAvailable` (`tools/registry/infrastructure.ts:438–445`).
- **Registration / availability predicate.** `applyInfrastructureServiceDerates` (`infrastructure-service.ts:242`) is called by every inventory mutation: `addInfrastructureAsset`, `inspectInfrastructureAsset`, `repairInfrastructureAsset`, `clearLinkedStorageFailure`, `applyInfrastructureConstruction`, `applyStructureWeatherDamage`, `advanceInfrastructureNight`, flood exposure and storage explosion.
- **Handler / engine mutation.** For each field it computes `generalFactor = fieldInfrastructureServiceFactor(state, field.id)` (line 248) and `drainageFactor = field.drainage === undefined ? undefined : drainageAssetServiceFactor(state, field.id)` (249–252), then writes `field.infrastructureServiceFactor = generalFactor` (262) and `field.drainage.assetServiceFactor = drainageFactor` (265).
- **Live consumer (drainage).** `DRAINAGE_ASSET_KINDS` includes `ditch`; `INFRASTRUCTURE_SERVICE_DERATES.ditch = 0.45` (line 148); `infrastructureKindFactor` = `derate + (1-derate)*service` (177–186), so a failed ditch → 0.45. `src/farmbench/engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay` multiplies by `field.assetServiceFactor` (line 194); `drainedWaterloggingFactor` (294) and `dailyTileDrainageMm` (206) consume it; `src/farmbench/engine/agronomy-field-weather.ts:312` passes the same `field.drainage` into `tileDrainageForSoilWater`, whose result feeds `updateSoilWithFlux` — a persisted soil-water change that reaches yield/trafficability. This is a live, persisted service-state change, not a notice.
- **Dead consumer (general).** Whole-source search for `infrastructureServiceFactor` finds only the writer (`infrastructure-service.ts:210/248/262`), a status read of the *drainage* factor (`registry/infrastructure.ts:1001`), and re-exports. No reader of `field.infrastructureServiceFactor` exists (DI-GENERAL-DERATE-DEAD).
- **Scheduler / Night caller.** Soil/agronomy quarter-day flux is the settlement consumer; Night `advanceInfrastructureNight` refreshes the derate after failure.
- **Persisted state and invariants.** `field.drainage.assetServiceFactor` (0..1, validated by `assertFieldDrainage`, tile-drainage.ts:450) and `field.infrastructureServiceFactor` (no invariant check).
- **Observation / alert.** Status shows factor; asset watch shows `serviceState` blocked/degraded/ok (`observe-views.ts:2588–2613`).
- **Ledger / NAV settlement.** Drainage service affects production yield and trafficability; no direct cash post for service.
- **Evidence class.** source-verified.

## Entity-specific checks (ditch)

- The prompt's explicit question — "if no live read consumes the ditch condition, record that as the finding" — is resolved: a live read exists via `field.drainage.assetServiceFactor`, and it changes persisted soil water. So the interaction is not a notice-only stub for tile-drained fields.
- `structureProvidesService` is live only for barn/shed (`tools/registry/housing.ts:319`, `tools/registry/machinery-logistics.ts:1512`); `failedStorageSpoilageFactor` is live only for a linked bin/silo/flower cooler (`engine/market-system.ts:631`, `tools/registry/storage.ts:2435`). Neither consumes ditch condition — as the prompt anticipated, and correctly so.
- On a field **without** `field.drainage`, `applyInfrastructureServiceDerates` still writes the general factor but nothing reads it; the ditch then affects only field blocking, NAV and notices. That gap is DI-GENERAL-DERATE-DEAD (Medium).
- Scope guardrail: `extendedSystems.power.availabilityFactor` (`power-system.ts#derivePowerAvailabilityFactor`/`applyPowerAvailabilityBucket`) is a power-domain NAV bucket, not a ditch seam; not credited here.

## Resolved since prior audit

- Confirmed current: `fieldInfrastructureServiceFactor` persists a general field derate (infrastructure-service.ts:210/262) — re-derived and found to have no live reader, hence DI-GENERAL-DERATE-DEAD rather than a "resolved" claim. The live `drainageAssetServiceFactor` path (195/265) is confirmed present and functional.

## Findings

- **DI-GENERAL-DERATE-DEAD (Medium)** — see `findings-and-fixes.md`.

Back to the [pack index](README.md).
