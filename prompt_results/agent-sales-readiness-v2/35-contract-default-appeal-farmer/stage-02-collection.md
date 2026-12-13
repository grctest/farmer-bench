# Stage 2 - Collection

**Question:** does `settleDueCollections` post a reduced receipt when a buyer defaults?

**Answer:** no. The haircut is posted by the deferred-payment branch of `settleDueForwardContracts`, and `settleDueCollections` never receives an item to settle.

## What works (source-verified)

- The deferred-payment payment branch (`src/farmbench/engine/marketing-contracts.ts:840-921`) reads the `buyer_default:<contract>` marker, applies `BUYER_DEFAULT_HAIRCUT_PCT`, posts the reduced cash receipt, and books the haircut as a `marketing` debit against the `receivables` credit (`:853-889`).
- `settleDueCollections` (`:323-371`) pays any scheduled `collection` item in the evening phase, moving cash in against `marketing`.
- When the marker is present, the buyer is blacklisted, standing drops by 25, a `BUYER_DEFAULT` notice is filed and `recordDefaultReputation` is applied (`:913-1019`).

## What is broken or missing for an agent

### Q35-02 - `settleDueCollections` is dead: no collection item is ever booked

A collection is booked only when `recoverableCents > 0` (`marketing-contracts.ts:921-948`), where `recoverableCents = round(haircutCents × BUYER_DEFAULT_COLLECTION_RECOVERY_PCT)` and `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT = 0` (`:155-163`). A reference scan finds `kind: 'collection'` written only in that branch, so no collection item ever exists and `settleDueCollections` always returns the state unchanged. The checked-in test `tests/unit/engine/p0-contracts-integrity.test.ts:170-213` asserts exactly that a later collection attempt does not restore cash.

**Why it matters:** the "reduced receipt" is not a collection path at all; it is an immediate cash payment with a permanent write-off. The prompt's anchor (`settleDueCollections`) names a function that never runs on a default.

**Fix:** either set a non-zero recovery share and let the delayed collection be real, or delete the collection branch and state that the haircut is a permanent immediate loss.

## Evidence

- Source symbols: `settleDueCollections`, `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT`, `BUYER_DEFAULT_COLLECTION_DELAY_DAYS`.
- Live-caller chain: `settleDueForwardContracts` (`marketing-contracts.ts:831`) -> duePayments haircut (`:853-921`) -> `settleDueCollections` (`:1021`).
- No dispatcher probe was run.
