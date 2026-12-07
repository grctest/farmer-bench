# Stage 8 - Settlement and evidence

Fixed evidence: seed 42 (prompt suggests `--seed 1`), current ruleset, "standard diversified farm", 365 days. Ledger delta: **not re-probed**.
Status: **partially works**.

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
| --- | --- | --- | --- |
| Cash posted from ledger | `postLedgerEntry` cash debit / crop_sales credit | `src/farmbench/tools/registry/markets-specialty.ts:1782` | source-verified |
| Inventory debited | `consumeInventoryQuantity` before posting | `src/farmbench/tools/registry/markets-specialty.ts:1596` | source-verified |
| Premium included | `identityPreservedSettlementCents` when gates pass | `src/farmbench/tools/registry/markets-specialty.ts:1373` | source-verified |
| Shortfall reduces cash | subtracted from payable | `src/farmbench/tools/registry/markets-specialty.ts:1403` | source-verified |
| Double settle guarded | `ALREADY_SETTLED` on the same lot | `src/farmbench/tools/registry/markets-specialty.ts:1039` | source-verified |
| Slot/day effect on cash | none | `src/farmbench/tools/registry/markets-specialty.ts:1390` | source-verified |
| 365-day evidence | would require a dispatcher probe | - | not re-probed |

## Trace

A florist delivery consumes the lot quantity, computes the grade-adjusted market quote, adds the per-bunch premium when the gates pass, subtracts any shortfall, and posts cash once. The contract records the settled lot id to prevent a second settlement. The delivery date/slot does not change the amount.

## What works

Premium and shortfall land in cash with a matching inventory debit, and double settlement is refused.

## What is broken

Timing (slot and due day) is economically inert (F62-1), and the variety evidence is weak (F62-2), so the "reconcile the programme premium" story is only partly true. No 365-day ledger evidence was produced.

## Fix

Close F62-1 and F62-2, then probe two seeds comparing an on-time full delivery, a late full delivery and a short delivery: the cash deltas must be ordered premium > late > short with equal bunch counts for the first two.
