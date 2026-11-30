# Stage 6 — Interaction with the enterprise it serves (`ditch`)

Verdict: **Partially functional** (drainage derate live only for tiled fields). Evidence: **source-verified**.

## Evidence matrix

| Gate | Current source symbol | Result |
|---|---|---|
| Derate authority | `INFRASTRUCTURE_SERVICE_DERATES.ditch = 0.45` (`infrastructure-service.ts:153-169`) | Pass |
| Persisted seam | `applyInfrastructureServiceDerates` (226-242) writes `field.drainage.assetServiceFactor` only when `field.drainage !== undefined` | Fail (DIT-07) |
| Consumer | `effectiveDrainageCoefficientMmPerDay` (`tile-drainage.ts:187`) reads the drainage factor | Pass (tiled only) |
| Other seams | `structureProvidesService` is barn/shed-only; `failedStorageSpoilageFactor` is bin/silo/cooler-only | Confirmed absent for ditch |

## Complete trace

- **Public tool/action + schema**: `register_infrastructure_asset {fieldId}`; `get_drainage_status` discloses tiled-field coefficients.
- **Availability predicate**: derate applies to fields whose id matches the asset's `fieldId` or to unscoped assets (`infrastructureKindFactor`).
- **Handler**: N/A; service factors are engine reads.
- **Engine mutation**: `addInfrastructureAsset`, `inspectInfrastructureAsset`, `repairInfrastructureAsset`, weather damage and flood exposure all call `applyInfrastructureServiceDerates` so the persisted factor follows state.
- **Scheduler/Night caller**: tile drainage passes consume the persisted factor; field-work gates consume `failedInfrastructureKinds` (stage 4).
- **Persisted state/invariants**: `field.drainage.assetServiceFactor` bounded by drainage invariants; no general field seam exists.
- **Observation/alert**: status tool publishes `serviceFactor` and `serviceAvailable`; drainage status publishes the coefficient for tiled fields.
- **Ledger/NAV**: no direct cash effect; yield/trafficability effects flow through tile drainage, not a NAV bucket for this service.
- **Exact source symbols**: `drainageAssetServiceFactor`, `applyInfrastructureServiceDerates`, `effectiveDrainageCoefficientMmPerDay`, `INFRASTRUCTURE_SERVICE_DERATES`.
- **Evidence class**: source-verified; runtime not re-probed.

## Finding

DIT-07 (Medium, open): a failed ditch on an untiled field has no persisted service consequence. Per the prompt, this absence is recorded rather than assumed away. The power-continuity bucket `extendedSystems.power.availabilityFactor` is documented as having no producer and is **not** credited here.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `infrastructure-service.ts#fieldInfrastructureServiceFactor`, `applyInfrastructureServiceDerates`. No dispatcher probe, live provider, `bun test` or full suite was run.
