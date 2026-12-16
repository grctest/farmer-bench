# Gate 4 - Propagating

| Trace field | Evidence |
|---|---|
| Public tool/action | defective ditch/culvert/lane/fence; loader breakdown |
| Engine | `infrastructure-service.ts#infrastructureFieldGate`, `#drainageAssetServiceFactor`; `tile-drainage.ts#effectiveDrainageCoefficientMmPerDay`; `farm-security.ts#theftExposureFactor`; `predation.ts`; `machinery-system.ts` paired-unit pause. |
| Spread path | blocked culvert -> flooded fields/crops; failed fence/gate -> escape/predation/theft; bad lane -> field access window; loader down -> every construct order pauses |
| Persistence | asset condition/failure flags |
| Observation | drainage/asset alerts |
| Recovery | clear outlet, repair |
| Buyer/disposal gate | damaged output grade |
| Ledger/NAV | repair and crop loss |
| Exact source symbol | `infrastructure-service.ts#infrastructureFieldGate` |
| Evidence class | source-verified |

**Verdict: PASS.**
