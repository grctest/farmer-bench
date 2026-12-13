# Stage 9 - Interaction with the crop enterprise it serves

**Verdict: Fully functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| Planting completion writes stand/population/depth/field history | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`; `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | source-verified |
| Calibration changes the actual stand | `crop-completion.ts` (`planterPopulationFactor`, `seedQuality` from `planterSeedErrorPct`/`unevenEmergencePenaltyPct`) | source-verified |
| Zone stand parity | `src/farmbench/engine/crop-zones.ts#zoneStandPlanterParity` | source-verified |
| `no_till_coulter` (250 kg, 45,000 c) and `precision_seed_meter` (40 kg, 85,000 c) are real options requiring `plant` | `src/farmbench/engine/machinery.ts#MACHINE_FACTORY_OPTIONS`, `#factoryOptionCapabilityMismatch`, `#factoryOptionsAdjustments`; `src/farmbench/tools/registry/machinery-configure.ts` | source-verified |
| Implement weight feeds compaction | `crop-completion.ts` (`implementWeightKg` from configure), `src/farmbench/engine/crop-operations.ts` (`machinePhysicsForOrder`), `src/farmbench/engine/machinery-system.ts` | source-verified |
| Options priced and persisted | `configure_machine` (option price posted, `installedOptions` stamped) | source-verified |

## Notes

- The loop is not a planted-acres counter: the calibration-driven population factor and seed quality are persisted into the stand, and implement weight reaches the compaction physics.
- A caller cannot name an option the attachment's capability does not support (`IMPLEMENT_INCOMPATIBLE`).
