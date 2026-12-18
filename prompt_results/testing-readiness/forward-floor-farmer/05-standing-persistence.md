# 05 - Standing persistence

## Intent (docs)

`lat.md/marketing-channels.md#Forward contracts and collections`: the buyer-default marker
is persisted state read at deferred-pay settlement; appeals are gated by
`appealEvidenceSatisfied` and restore the priced hit through `restoreDefaultReputation`.

## Source truth

- `buyerDefaultKey(contractId)` is **contract-scoped**, not buyer-scoped
  (`src/farmbench/engine/marketing-contracts.ts:151-153`).
- The marker lives in `programsState.applications`, which is part of persisted farm state,
  so it survives phase and year boundaries until the deferred payment settles or an appeal
  clears it.
- Re-signing with the same buyer creates a new contract id, so a new `buyerDefaultKey` is
  absent. Re-signing is instead blocked by the buyer blacklist check in
  `signForwardContract` (lines 486-498, `BUYER_BLACKLISTED`), and
  `buyerStandingBlock` (`src/farmbench/engine/buyer-standing.ts:222-235`) blocks the
  buyer's sale standing with `BUYER_SUSPENDED`.
- A granted appeal clears the buyer's blacklist entry and its `buyer_default:` markers
  (`src/farmbench/tools/registry/market-channels.ts:360-376` calling
  `clearBuyerDefaultMarkers`).

## Assessment

The marker persists across a phase boundary (pass) but not across a re-sign (new contract
id). Today the blacklist covers the re-sign attempt, so no agent can escape a default by
re-signing; the persistence is carried by buyer standing rather than by `buyerDefaultKey`
(P32-F3, Low). If the blacklist were ever cleared without the marker (or a buyer-scoped
appeal were added), the haircut would not follow the buyer.
