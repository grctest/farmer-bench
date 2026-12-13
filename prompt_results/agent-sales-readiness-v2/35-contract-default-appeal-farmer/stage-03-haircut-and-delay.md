# Stage 3 - Haircut and delay

**Question:** are `BUYER_DEFAULT_HAIRCUT_PCT` and `BUYER_DEFAULT_COLLECTION_DELAY_DAYS` applied to the real cash timing and amount?

## What works (source-verified)

- `BUYER_DEFAULT_HAIRCUT_PCT = 0.5` (`src/farmbench/engine/marketing-contracts.ts:148`) drives the posted amount in the deferred-payment branch: `haircutCents = round(receivable × 0.5)`, `paidCents = receivable − haircut` (`:858-861`). The cash receipt is real and the loss is booked to `marketing` (`:862-889`). The checked-in test `tests/unit/engine/markets-lien-buyer-default.test.ts:218-247` asserts cash rises by `5,000 − 2,500` when the marker exists (read, not run).
- The receivable is then zeroed and the contract marked settled (`:897-911`).

## What is broken or missing for an agent

### The delay never delays anything

`BUYER_DEFAULT_COLLECTION_DELAY_DAYS = 30` (`marketing-contracts.ts:156`) is used only to book a future collection for the haircut half (`:925-948`). Because the recovery share is 0 (`:163`), no collection is booked, so the written-off 50% is lost immediately and the constant changes no cash timing. The remaining cash is paid on the contract's ordinary payment day, not 30 days later. The constant is therefore purely decorative.

**Fix:** either model the delayed recovery (non-zero recovery share plus the collection item) or remove the constant and its notice branch, and document that the haircut is permanent at payment time.

### Q35-01 dependency

The haircut path is unreachable in production without a `buyer_default:` marker (see [stage-01-orientation.md](stage-01-orientation.md)).

## Evidence

- Source symbols: `BUYER_DEFAULT_HAIRCUT_PCT`, `BUYER_DEFAULT_COLLECTION_DELAY_DAYS`, `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT`.
- Live-caller chain: `settleDueForwardContracts` (`marketing-contracts.ts:840-921`) -> `postLedgerEntry` (`:862-889`).
- No dispatcher probe was run.
