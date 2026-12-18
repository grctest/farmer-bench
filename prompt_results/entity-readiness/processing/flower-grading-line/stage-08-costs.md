# Stage 8 — Labour, energy and packaging costs

**Verdict: Pass for the substitute benches; N/A for a line that does not exist.** Evidence: **source-verified**.

## Complete trace

| Gate | Evidence | Exact symbol / location | Class |
|---|---|---|---|
| Published rates | Postharvest `POSTHARVEST_LABOUR_CENTS_PER_MINUTE = 30`; value-added `VALUE_ADDED_LABOUR_CENTS_PER_MINUTE = 25`. Both charged directly, no `/60`. | `postharvest.ts:207`; `value-added-processing.ts:398` | source-verified |
| Per-batch posting | Bench: `labourCents = minutes/kg × kg × 30`, `energyCents = 2c/kg`, posted `labor`/`utilities` debit, `cash` credit. | `postharvest.ts#processHarvestLot` (`:594-600, 676-699`) | source-verified |
| Per-batch posting (va) | `labourCostCents`, `energyCostCents`, optional `packagingCostCents = 3c/kg`; posted `inventory` debit, `cash` credit (capitalised into lot). | `value-added-processing.ts:1019-1105` | source-verified |
| Recurring/Night energy | Cooler structure wear/energy is a separate infrastructure seam; `advanceProcessingNight` posts spoilage write-downs, not energy. | `infrastructure-assets.ts`, `value-added-processing.ts:1233-1252` | source-verified |
| Caller zero-cost label | No cost argument at either tool; all costs derived from published rates and source quantity. | tool schemas; handlers above | source-verified |
| NAV/score inclusion | `computeNav` counts `inventory` and `structures`; ledger postings feed cash; `assertLedgerBalanced` guards. | `scoring.ts:771-803, #computeNav (1032)`; `ledger.ts#postLedgerEntry (150)` | source-verified |

## Evidence matrix

| Required property | Present? | Source |
|---|---|---|
| Labour/energy/packaging posted from persisted batch size + published rates | Yes | both handlers |
| Costs recur on live ticks / per batch | Yes (per batch; Night spoilage) | handlers |
| `scoreFarmRun`/`computeNav` include them | Yes (cash/inventory/structures) | `scoring.ts` |
| Caller cannot supply zero-cost label | Yes | tool schemas |

**Caveat (FG-04, Medium):** the bench books the 15% value premium to `other_income` at processing time (`postharvest.ts:684-697`) rather than at sale; labour/energy costs are correct, but revenue recognition timing is materially misleading.
