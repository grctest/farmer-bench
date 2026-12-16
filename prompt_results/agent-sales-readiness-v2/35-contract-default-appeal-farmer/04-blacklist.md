# Stage 4 — Blacklist

Question: does `buyerDefaultKey` create a marker that removes the buyer from future offers?

## What works

- **source-verified** `buyerDefaultKey(contractId)` is `buyer_default:<contractId>` (`marketing-contracts.ts:151`).
- **source-verified** Its readers are the deferred-pay settlement (`:316`, `:857`) and the appeal's marker cleanup (`clearBuyerDefaultMarkers`, `:305-315`). A present marker selects the haircut branch.
- **source-verified** When the branch runs it appends the buyer to `blacklistedBuyers` and cuts counterparty standing by 25 (`:950-970`), and `buyerStandingBlock` then blocks the buyer at spot, elevator and contract signing (`buyer-standing.ts:222-235`).

## What is broken

- **source-verified** No writer exists for the marker anywhere in `src/`: grep finds only the definition, the two readers and the appeal cleanup. It is never appended to `programsState.applications` by a contract event, a missed payment or a tool. Therefore the buyer-default branch, the blacklist it writes and the haircut are all unreachable through ordinary play.
- **source-verified** The only reachable blacklist is the score-band one (`blacklistCause: 'band'`) caused by repeated `recordDefaultReputation` hits (e.g. seller shortfalls), and that list entry is never written, so the appeal tool refuses it.

Fix: write the marker when a deferred-pay receivable goes unpaid past its payment day (or on a buyer-refused contract), and allow appeals for band-caused blacklists.
