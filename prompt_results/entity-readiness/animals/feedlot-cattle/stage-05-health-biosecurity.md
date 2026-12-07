# Stage 5 - Health and biosecurity: best and worst

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Treatment/withdrawal | `src/farmbench/engine/livestock-health.ts#recordTreatment`, `#withdrawalTicksRemaining`; `livestockSaleGate` before carcass shipment | source-verified |
| Disease | `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` (Night) | source-verified |
| Welfare | `src/farmbench/engine/livestock-welfare.ts#herdWelfare` | source-verified |
| Vet | `src/farmbench/engine/livestock/call-vet.ts#callVetLivestock` settles a ledger fee | source-verified |
| Medicated animal cannot ship | sale gate checks withdrawals from persisted treatments; caller cannot clear them | source-verified |

## Findings

None new. The carcass outlet and live-sale outlet share the same gate per `lat.md/tool-plumbing.md`; outlet parity was not runtime-probed.
