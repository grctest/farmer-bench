# Flower cutting crew stages 6-7: PPE/heat/safety and cost posting

## Stage 6 - PPE, heat and safety

| Item | Evidence | Class |
| --- | --- | --- |
| `PPE_PROFILES.cut_gloves` (hazardFactor 0.6) | `src/farmbench/engine/labour-compliance.ts:154` | source-verified |
| `usablePPEQuantity` caps to employed heads | `src/farmbench/engine/labour-compliance.ts:172` | source-verified |
| `ppeHazardFactor` combines stock | `src/farmbench/engine/labour-compliance.ts:178` | source-verified |
| `buyPPE` exposed as `buy_ppe` | `src/farmbench/tools/registry/compliance.ts:897` | source-verified |
| `flowerCutPPEStocked` gate in posting | `src/farmbench/engine/labour.ts:252` | source-verified |
| `heatInjuryFactor` / `safetyIncidentRate` live only in Night labor pass | `src/farmbench/engine/labor-system.ts:254`, `:798` | source-verified |
| Filing tools `file_labour_compliance` | `src/farmbench/tools/registry/compliance.ts:866` | source-verified |

PPE is a real gate on the posting path, but the synchronous cut path applies no heat/injury consequence; a cut in dangerous heat still posts. Verdict: **partially functional** (FCC-04).

## Stage 7 - Cost posting: wages and owner labour

| Item | Evidence | Class |
| --- | --- | --- |
| `settleWorkerPay` | `src/farmbench/engine/labor.ts:351` | source-verified |
| `ownerLaborCostCents` | `src/farmbench/engine/labor.ts:606` | source-verified |
| `postLedgerEntry` for the cut labour | `src/farmbench/engine/crop-completion.ts:1609` | source-verified |
| `assertWithholdingReconciled` | `src/farmbench/engine/labor.ts` (cited by prompt) | source-verified |
| Night payroll settlement | `src/farmbench/engine/labor-system.ts:931` | source-verified |

Per-cut pay is posted once (keyed posting) through `updateWorkerDay` -> wages accrual, and the fallback posts a ledger charge when no posting exists. However, the fallback still **completes the cut** even when the posting refused for missing crew/PPE (`src/farmbench/engine/crop-completion.ts:1595`-`1626`), so the advertised crew/PPE gate is not authoritative on the completion path. Verdict: **partially functional** (FCC-03).
