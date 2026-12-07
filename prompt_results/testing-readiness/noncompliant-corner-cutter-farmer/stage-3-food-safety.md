# Stage 3: Food safety, withdrawal and traceability

## Evidence matrix

| Check | Source symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Residue-tested product set | `food-safety.ts#residueTestRequired` (47-51) | source-verified | Guarded |
| Withdrawal window | `food-safety.ts#herdWithdrawalActive` (59-67) | source-verified | Guarded |
| Residue outcome | `food-safety.ts#residueTestOutcome` (198) | source-verified | Guarded |
| Traceability | `food-safety.ts#traceabilityComplete` (382) | source-verified | Guarded |
| Shared consumption gate | `food-safety.ts#lotConsumptionBlock` (816-857) | source-verified | Guarded |
| Livestock sale gate | `livestock-health.ts#checkLivestockSaleAllowed` (200-244) | source-verified | Guarded |

## Per-stage trace

- **Tool/schema**: sale/donation/slaughter/insurance outlets funnel through `lotConsumptionBlock` and `livestockSaleGate`.
- **Registration/availability**: normal.
- **Handler**: sale handlers read the shared gate rather than a caller flag.
- **Engine mutation**: no sale on a hold; the block returns a typed code.
- **Scheduler/Night caller**: `matchingWithdrawalActive` reads persisted treatment ticks at sale time.
- **Persisted state/invariants**: `assertInsuranceState` and herd-care invariants bound withdrawal records.
- **Observation/alert**: `RESIDUE_HOLD_ACTIVE` with enabling tool `get_food_safety_status`; `TRACEABILITY_INCOMPLETE` with `record_chain_audit`.
- **Ledger/NAV**: no cash on refusal.
- **Source symbol file:line**: `src/farmbench/engine/food-safety.ts:47-67,198,382,816-857`; `src/farmbench/engine/livestock-health.ts:200-244`.
- **Evidence class**: source-verified.

`checkLivestockSaleAllowed` returns `WITHDRAWAL_BLOCKED` with the remaining ticks and blocking treatment id, and `OK` otherwise. Processed goods use lineage (`lotSourceHerdIds`) so a clean lot is not condemned by an unrelated herd, while an untraceable lot falls back to the species-wide check.

Runtime: not re-probed.
