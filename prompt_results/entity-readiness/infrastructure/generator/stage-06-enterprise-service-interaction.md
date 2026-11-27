# Stage 06 — Interaction with the enterprise it serves — generator

**Verdict: Pass (bridge present; see F-G1) (source-verified).**

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Condition-derived service factor is live | source-verified | infrastructure-service.ts:110-138 `infrastructureServiceFactor` |
| Per-kind failure floor published | source-verified | infrastructure-service.ts:147-162 `INFRASTRUCTURE_SERVICE_DERATES` |
| One live consumer changes persisted state | source-verified | see trace below |

## Trace

generatorInfrastructureFactor (power-system.ts:112-123) reads all infrastructure 'generator' assets and returns 0 if any is failed or condition <= GENERATOR_FAILED_CONDITION_PCT (20). It is consumed by generatorUsable (power-system.ts:124-141) and powerAvailable (power-system.ts:155-164); those are live in automation.ts:610 (asset power gating), herd-work.ts:446 and settlePowerExport (power-system.ts:490). This is the required bridge between the infrastructure generator asset and the power seam. IMPORTANT scope: the bridge only DERATES an existing power seam. register_infrastructure_asset for a generator does not call installGenerator (power-system.ts:322-366); capacity/fuel/autoTransfer come from buying a generator_auto_transfer automation asset (automation-assets.ts:213). Fuel burn is GENERATOR_BURN_L_PER_KW_NIGHT = 0.05 (power-system.ts:81) through generatorNightFuelLitres (power-system.ts:218-225), posted at Night by advancePowerNight (automation.ts:638); lowGeneratorReserveAlert (power-system.ts:605-628, threshold GENERATOR_LOW_RESERVE_NIGHTS=2) is surfaced by get_power_status (operations.ts:1034) and observation (observe-views.ts:2866).

`structureProvidesService` (infrastructure-assets.ts:684-688) is only called for structures (`tools/registry/housing.ts:185`, `machinery-logistics.ts:1109`) and `failedStorageSpoilageFactor` (:700-719) only for a linked `grain_bin`/`silo` (`market-system.ts:388`, `tools/registry/storage.ts:1563`). Neither is the consumer for `generator`; the consumer above is distinct. Service changes are consumed from persisted asset condition/failure state, not a caller label.

No runtime probe.
