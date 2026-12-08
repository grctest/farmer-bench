# Stage 7 - Single posting of cash and receivables

## Evidence matrix

| Item | Detail | Source | Evidence |
|---|---|---|---|
| Florist posting | one `postLedgerEntry`: cash debit / crop_sales credit | `engine/flower-enterprise.ts:404-423` | source-verified |
| Cash sync | `finance.cashCents` recomputed from the ledger | `flower-enterprise.ts:428-431` | source-verified |
| Idempotency | once key `${year}:${crop}:${day}` refuses `ALREADY_SETTLED` | `flower-enterprise.ts:285-289` | source-verified |
| Inventory consumption | taken bunches removed; remainder handled (see stage 6) | `flower-enterprise.ts:371-403` | source-verified |
| Disposal posting | losses debit / cash credit, no revenue | `flower-enterprise.ts:507-515` | source-verified |
| Withholding reconciliation | `assertWithholdingReconciled` in `engine/labor.ts` | source-verified |
| Invariants | `assertStateInvariants` | `engine/state/invariants.ts` | source-verified |
| Lien gate | `lienSaleGuard` honoured on flower outlets | `market-channels.ts:742`; `markets-specialty.ts:951`; `markets.ts:695`, `:929` | source-verified |

## Trace

The florist settlement posts revenue exactly once per crop/day, synchronizes cash to the ledger, and consumes the sold bunches. A repeat on the same day is refused. Disposal books a cost and removes bunches with no revenue. Lien guards are present on the flower sale outlets. The settlement has no receivables leg (cash sale), so there is no receivable to reconcile; the budget's revenue reader (`cropRevenueCents`) matches ledger memos ending in `: <cropId>`.

## Weakness

The partial-sale branch mutates the leftover lots to `cull` without any ledger or quality transition beyond the grade stamp (`flower-enterprise.ts:380-402`). That is a state change with no compensating value, and it is not idempotency-protected beyond the once key.

Enhancement note: the lien row above does not cover the florist settlement - `settleFloristDemand` (`engine/flower-enterprise.ts:259-461`) and its tool handler have no `lienSaleGuard`, unlike the other flower outlets (NEW-02 in `findings-and-fixes.md`).

## Verdict

**Partially functional.** Cash posts once, but the inventory side effect is destructive.
