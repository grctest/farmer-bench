# Findings and fixes — contract default and appeal

Verdict **NOT-READY**: the default/appeal loop has no reachable trigger, and the 30-day collection delay is dead.

## F1 [High] `buyerDefaultKey` marker is never written

- **Where:** `src/farmbench/engine/marketing-contracts.ts#buyerDefaultKey` (`:151`); readers at
  `:316`, `:857`; cleanup at `:305-315`.
- **Why:** no ordinary workflow appends the marker to `programsState.applications`, so the
  haircut/blacklist/default-reputation branch in `settleDueForwardContracts` (`:855-1016`) never runs.
- **Fix:** write the marker when a deferred-pay receivable passes its payment day unpaid (or on a
  buyer-refused contract), and clear it on the appeal.
- **Evidence:** source-verified (grep finds no writer).

## F2 [Medium] The 30-day collection delay has no live effect

- **Where:** `BUYER_DEFAULT_COLLECTION_DELAY_DAYS` (`marketing-contracts.ts:156`) with
  `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT = 0` (`:163`), used at `:920-945`.
- **Why:** `recoverableCents = haircut * 0 = 0`, so no collection is booked and `settleDueCollections` never sees one; the haircut is a permanent write-off and the delay is dead.
- **Fix:** calibrate a positive recovery share or remove the delay machinery and document the final haircut.
- **Evidence:** source-verified.

## F3 [Medium] Band-caused blacklist is unappealable

- **Where:** `src/farmbench/engine/buyer-standing.ts:188-235`; appeal guard
  `src/farmbench/tools/registry/market-channels.ts:287-295`.
- **Why:** the appeal only accepts buyers on the persisted list, but a score < 15 blacklists via the band. Repeated seller-shortfall hits (`marketing-contracts.ts:1400`) can produce this.
- **Fix:** accept band-caused appeals or add score recovery.
- **Evidence:** source-verified.

## F4 [Medium] Seller shortfall is recorded as a buyer default

- **Where:** `src/farmbench/engine/marketing-contracts.ts:1370-1410`.
- **Why:** the comment says it is not a buyer default, but `recordDefaultReputation` and the defaults counter are applied to the buyer, lowering the farmer's own future price.
- **Fix:** use a seller-relationship record instead.
- **Evidence:** source-verified.

## F5 [Low] Appeal outcome is hard-coded

- **Where:** `src/farmbench/tools/registry/market-channels.ts:334-337` (`const granted = true`).
- **Why:** the seeded `draw` is echoed as `reviewDraw` but never decides anything.
- **Fix:** derive `granted` from the draw and evidence, or drop the draw.
- **Evidence:** source-verified.

## Verified working

- **source-verified** The haircut branch, if reached, pays `receivable * (1 - 0.5)` through a balanced ledger entry, zeroes the receivable and updates contract status.
- **source-verified** `settleDueCollections` posts real cash for due collection items.
- **source-verified** `appeal_contract_default` enforces an evidence-corroborated gate, charges a fee, clears the list entry and restores standing/reputation.
- **source-verified** The marker is cleared on a granted appeal.
