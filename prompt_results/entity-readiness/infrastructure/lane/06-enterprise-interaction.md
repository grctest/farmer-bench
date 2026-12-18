# Stage 6: Interaction with the enterprise it serves

**Stage verdict: Partially functional (source-verified).** A live drainage-kind service consumer exists and changes persisted soil water, but the separate *general* per-field derate written for the lane has no live reader (LN-GENERAL-DERATE-DEAD). No runtime probe was performed.

## Persona / frame

Seed `lane-audit-1`, ruleset `standard`, opening `standard`, horizon 365 days. Question: does the lane's condition change a persisted service/production variable, not merely publish a notice?

## Evidence matrix

| Gate | Status | Evidence (source-verified) |
|---|---|---|
| Exposed | PASS | `drainageAssetServiceFactor` / `fieldInfrastructureServiceFactor` exported; service factor visible in status. |
| Reachable | PASS | Every inventory mutation calls `applyInfrastructureServiceDerates`; no hidden precondition. |
| Executed | PASS | Derate written to `field.drainage.assetServiceFactor` and read by the drainage coefficient on soil/agronomy ticks. |
| Effective | PARTIAL | **Drainage-kind factor is live** (tile-drained fields); the **general `field.infrastructureServiceFactor` has no live reader** (LN-GENERAL-DERATE-DEAD). |
| Observable and recoverable | PASS | Status publishes `serviceFactor`/`serviceAvailable`; repair restores factor 1. |
| Settled and durable | PASS | Derate persists on the field; the drainage factor is invariant-validated; the general factor is not. |
| Repeatable and economical | Not re-probed | No fixed-seed run executed. |

## Complete trace

- **Public tool / action + schema.** No standalone "service" tool; service is a persisted field seam read by production. `get_infrastructure_status` exposes `serviceFactor: infrastructureKindFactor(...)` and `serviceAvailable` (`tools/registry/infrastructure.ts:438–445`); `get_drainage_status` exposes `infrastructureServiceFactor: drainage.assetServiceFactor ?? 1` (1001).
- **Registration / availability predicate.** `applyInfrastructureServiceDerates` (`infrastructure-service.ts:242`) is called by every inventory mutation: `addInfrastructureAsset`, `inspectInfrastructureAsset`, `repairInfrastructureAsset`, `clearLinkedStorageFailure`, `applyInfrastructureConstruction`, `applyStructureWeatherDamage`, `advanceInfrastructureNight`, flood exposure and storage explosion.
- **Handler / engine mutation.** For each field it computes `generalFactor = fieldInfrastructureServiceFactor(state, field.id)` (248) and `drainageFactor = field.drainage === undefined ? undefined : drainageAssetServiceFactor(state, field.id)` (249–252), then writes `field.infrastructureServiceFactor = generalFactor` (262) and `field.drainage.assetServiceFactor = drainageFactor` (265).
- **Live consumer (drainage).** `DRAINAGE_ASSET_KINDS` includes `lane` (167); `INFRASTRUCTURE_SERVICE_DERATES.lane = 0.75` (150); `infrastructureKindFactor` = `derate + (1−derate)*service` (177–186), so a failed lane → 0.75 floor. `src/farmbench/engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay` multiplies by `field.assetServiceFactor` (194); `drainedWaterloggingFactor` (294) and `dailyTileDrainageMm` (206) consume it; `agronomy-field-weather.ts` passes `field.drainage` into `tileDrainageForSoilWater`, feeding `updateSoilWithFlux` — a persisted soil-water change that reaches yield/trafficability. This is a live, persisted service-state change, not just a notice.
- **Dead consumer (general).** A whole-source search for `infrastructureServiceFactor` finds only the writer (`infrastructure-service.ts:210/248/262`), a status read of the *drainage* factor (`registry/infrastructure.ts:1001`), and re-exports. **No reader of `field.infrastructureServiceFactor` exists** (LN-GENERAL-DERATE-DEAD).
- **Scheduler / Night caller.** Soil/agronomy tile flux is the settlement consumer; Night `advanceInfrastructureNight` refreshes the derate after failure.
- **Persisted state and invariants.** `field.drainage.assetServiceFactor` (0..1, validated by `assertFieldDrainage`, `tile-drainage.ts:450`) and `field.infrastructureServiceFactor` (no invariant check).
- **Observation / alert.** Status shows the factor; asset watch shows `serviceState` blocked/degraded/ok (`observe-views.ts:2588–2613`).
- **Ledger / NAV settlement.** Drainage service affects production yield and trafficability; no direct cash post for the service factor. NAV carries the lane through `scoring-nav-helpers.ts:27–40`.
- **Exact source symbols.** `DRAINAGE_ASSET_KINDS` (`infrastructure-service.ts:164`), `INFRASTRUCTURE_SERVICE_DERATES.lane = 0.75` (150), `infrastructureKindFactor` (177), `fieldInfrastructureServiceFactor` (210), `applyInfrastructureServiceDerates` (242), `effectiveDrainageCoefficientMmPerDay` (`tile-drainage.ts:185`).
- **Evidence class.** source-verified.

## Entity-specific checks (lane)

- The prompt's explicit question — "if no live read consumes the lane condition, record that as the finding" — is resolved in the negative: a live read exists via `field.drainage.assetServiceFactor` (lane is a drainage kind), and it changes persisted soil water. The interaction is not a notice-only stub for tile-drained fields.
- `structureProvidesService` is live only for barn/shed (`tools/registry/housing.ts:319` and `machinery-logistics.ts`); `failedStorageSpoilageFactor` is live only for a linked bin/silo/flower cooler (`engine/market-system.ts:631`, `tools/registry/storage.ts:2435`). Neither consumes lane condition — as the prompt anticipated, and correctly so.
- On a field **without** `field.drainage`, the general factor is still written but nothing reads it; the lane then affects only field blocking, NAV and notices. That gap is LN-GENERAL-DERATE-DEAD (Medium).
- Scope guardrail: `extendedSystems.power.availabilityFactor` (`power-system.ts#derivePowerAvailabilityFactor` / `applyPowerAvailabilityBucket`) is a power-domain NAV bucket, not a lane seam; not credited here (`scoring.ts:35` documents it as opt-in and neutral by default).

## Resolved since prior audit

- The prompt note claims `fieldInfrastructureServiceFactor` "persists a general field derate, so service no longer depends only on tile drainage." Re-derived from current source: the writer is present (210/262) but has **no reader**, so the note is not borne out. The live `drainageAssetServiceFactor` path (195/265) is confirmed present and functional. Recorded as LN-GENERAL-DERATE-DEAD.

## Findings

- **LN-GENERAL-DERATE-DEAD (Medium)** — see `findings-and-fixes.md`.

Back to the [pack index](README.md).
