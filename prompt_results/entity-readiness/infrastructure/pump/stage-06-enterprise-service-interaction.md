# Stage 06 — Interaction with the enterprise it serves (pump)

**Intent.** Pump condition must change a persisted stock-water/irrigation variable.

| Gate | Current source | Result |
|---|---|---|
| Condition-derived service | `infrastructureKindFactor` (178-187); `INFRASTRUCTURE_SERVICE_DERATES.pump = 0` (line 160) | Pass |
| Live consumer | `water-operations.ts#waterSystemStatus` (lines 222-237): `pumpServiceFactor = infrastructureKindFactor(state,'pump')`, `supplyL` derated; `failedPumpAssetIds` listed | Pass |
| Status disclosure | `get_infrastructure_status` adds `waterServiceAvailable` for pump/well (363-369) | Pass |
| Scope checks | `structureProvidesService` -> barn/shed; `failedStorageSpoilageFactor` -> bin/silo; neither reads pump condition | Pass (N/A) |

**Evidence matrix:** live reader (water-operations.ts 222) [source-verified Pass]; supplyL consequence [source-verified Pass]; derate 0 [source-verified Pass]; status disclosure [source-verified Pass].

**Findings:** none. The prompt's conditional finding does not apply: a live reader derates stock-water supply. **Regression:** + failed pump -> `supplyL` 0 and `waterServiceAvailable:false`; - repair restores supply factor 1.
