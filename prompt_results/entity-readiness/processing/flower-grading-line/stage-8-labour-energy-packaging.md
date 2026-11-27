# Stage 8 — Labour, energy and packaging costs (`flower_grading_line`)

Verdict: **partially functional**. Evidence class: **source-verified**.

## Evidence matrix

| Gate | Evidence | Source symbol |
|---|---|---|
| Labour rate | `VALUE_ADDED_LABOUR_CENTS_PER_MINUTE = 25`, per-batch cost from profile minutes × kg | `engine/value-added-processing.ts:292, 665–670` |
| Energy | Profile `energyCentsPerKg` (bouquet 60¢/kg) | `value-added-processing.ts:151, 671` |
| Posting | One `postLedgerEntry` debits inventory and credits cash by `totalCostCents` | `value-added-processing.ts:729–748` |
| Cash guard | `INSUFFICIENT_FUNDS` before the posting | `value-added-processing.ts:673–675` |
| Postharvest alternative | `POSTHARVEST_LABOUR_CENTS_PER_MINUTE = 30` and energy per kg | `engine/postharvest.ts:162, 444–451` |
| Packaging gap | No packaging/consumable rate exists in either profile table or ledger posting | source-verified |
| Scoring | NAV inventory and structures buckets include the capital and batch cost | `engine/scoring.ts#computeNav` |

## Complete trace

- **Tool/schema**: costs are not caller arguments; ignored price/value keys are echoed in `ignoredArgs`.
- **Reachable/executed**: cost computed from consumed kg after capacity guard; zero-cost labels cannot be supplied.
- **Scheduler/Night**: no recurring line charge beyond per-batch and nightly spoilage.
- **Persisted state/invariants**: ledger, cash, lot value; invariants check value consistency.
- **Observation**: `get_value_added_status` returns batch `costCents` data.
- **Ledger/NAV**: cost posted once per batch.
- **Exact fix**: add `packagingCentsPerKg` and `coolingEnergyCentsPerKg` to the new line profile and include them in `processValueAddedBatch`'s `totalCostCents` and ledger memo; expose them in `get_value_added_status`.
- **Positive regression**: a 100 kg graded bunch batch posts labour + cooling + packaging from persisted rates; buyer cash falls exactly once.
- **Negative regression**: an over-capacity or insufficient-cash batch posts nothing.
