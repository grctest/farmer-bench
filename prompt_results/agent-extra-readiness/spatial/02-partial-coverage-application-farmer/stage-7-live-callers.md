# Stage 7 — Live callers

Question: trace live callers of the four deposit helpers; are they reached from a tool-driven work order, or only from tests?

| Helper | Live caller chain | Verdict |
| --- | --- | --- |
| `applyFertilizerToZones` | `crop-zone-commit.ts:1392` ← `applyZoneDECommit` ← `runScheduler` (`scheduler/index.ts:1157,2586`) ← scheduler tick ← `runTick` ← `endPhase` | Live |
| `applyManureToZones` | `crop-zone-commit.ts:191` (`applyPenManureZoneSpread`) ← zone commit; tool `manure.ts` books the record | Live |
| `applySprayToZones` | `crop-zone-commit.ts:1424` (same scheduler chain) | Live |
| `applyLimeToZones` | `crop-zone-commit.ts:1355` (same scheduler chain) | Live |
| `bufferMaskBlocked` | none; tests only (`tests/unit/engine/spatial-nutrients-spray-health.test.ts`) | Dead |
| `sprayDamageForDeposit` | `crop-operations.ts:1168` (legacy field spray) and `sprayOutcomeForCell` (`spatial-nutrients-spray-health.ts:741`, reached from `applySprayToZones`) | Live |
| `spreadPestZoneToZone` | `crop-zone-commit.ts:1692,1701` (`applySpilloverProducer`) | Live |
| `coverageCappedRate` | inside the three zone appliers only | Live (internal) |
| `workedFraction` | `work-orders.ts:1269` (acre sanity check), `coverage.ts#coverageMetadata` | Live but not an application input |

## Assessment

The application helpers are reached from tool-driven work orders. The coverage mask and the buffer mask are not: `workedFraction` is used for bookkeeping, `bufferMaskBlocked` is dead. That is the core partial-coverage gap.

Runtime behavior: **not re-probed**.
