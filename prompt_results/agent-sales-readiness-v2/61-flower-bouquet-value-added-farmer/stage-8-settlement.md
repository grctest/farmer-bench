# Stage 8 - Settlement and evidence

Fixed evidence: seed 42 (prompt suggests `--seed 1`), current ruleset, "standard diversified farm", 365 days. Ledger delta: **not re-probed**.
Status: **partially works**.

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
| --- | --- | --- | --- |
| Inventory debited at settlement | `consumeInventoryQuantity` | `src/farmbench/tools/registry/markets-specialty.ts:1596`; `src/farmbench/engine/value-added-processing.ts:775` | source-verified |
| Cash posted from ledger | `sellSpotLot` posts and recomputes cash | `src/farmbench/tools/registry/markets.ts:215` | source-verified |
| Batch record kept for lineage | origin batch required at sale | `src/farmbench/tools/registry/markets.ts:182` | source-verified |
| Grade reaches cash | no | `src/farmbench/tools/registry/markets.ts:215` | source-verified |
| 365-day cash evidence | would require a dispatcher probe | - | not re-probed |
| Committed prior reports | `prompt_results/agent-readiness-v2` sweeps exist in the tree | - | committed-artifact |

## Trace

A sale consumes the finished lot quantity and posts cash/crop_sales through the shared spot helper. The batch record survives (pruned only when the lot is gone), so the spoilage and lineage gates still apply after the sale of other lots. Because the grade is dropped before pricing, the ledger delta is a flat register-price delta for every florist grade.

## What works

Cash and inventory move together, once, through the same ledger helper used by other crop sales.

## What is broken

The economic magnitude is not grade-sensitive (F61-1), and one advertised outlet is unreachable (F61-2). The 365-day path could not be probed in this audit.

## Fix

Close F61-1 and F61-2, then re-run the fixed-seed probe comparing a `florist_a` and a `florist_c` bouquet sale and confirm a strictly larger cash delta for the premium bouquet with an equal inventory debit.
