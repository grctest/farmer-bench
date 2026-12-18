# Stage 2 — Spot cash posting

**Question:** does a cash sale post to the ledger and move `finance.cashCents` by exactly the same amount?

**Docs:** `lat.md/finance.md#Ledger`, `lat.md/marketing-channels.md#Elevator and freight`, `lat.md/tools.md#Dispatcher sessions`.

## What works

- `sell_spot` is a registered `markets` tool at order 22, phase `'E'` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`, lines 124–134). It prices the lot from engine state, settles through `sellSpotLot` (line 769) and then posts tool-layer friction and queue-idle costs, re-deriving cash from the ledger after each of those postings (lines 799–825 and 830–856).
- `src/farmbench/engine/markets.ts#sellSpotLot` (lines 932–1138) is the shared settlement for spot, elevator and contract deliveries. It computes `cashCents = farm.finance.cashCents + revenueCents` for a cash settlement (lines 1048–1052), posts the balanced entries to `cash` plus `crop_sales` (lines 1055–1093), and returns the state with both `ledger` and `finance.cashCents` (lines 1094–1102). The same function posts to `receivables` instead of `cash` for a deferred sale, in which case `cashCents` is the unchanged balance.
- `settle_elevator` (`src/farmbench/tools/registry/logistics.ts`, order at line 1406) settles the hauled lot through the same `sellSpotLot`, then posts grade dockage and queue costs while recomputing cash from the ledger after each post (lines 1942–1984). Before returning it reconciles the advertised settlement ticket against the ledger cash delta and fails closed with `SETTLEMENT_RECONCILIATION_FAILED` on a variance (lines 2003–2026) instead of crediting an unverified amount.
- The dispatcher validates every such tool result with the full hub before committing it (`src/farmbench/runner/dispatcher.ts#invokeToolCore`, lines 1618–1640).

## What is broken or missing

- The mirror is manual. `sellSpotLot` reads the *previous* `farm.finance.cashCents` and adds revenue instead of deriving the new cash from the posted ledger (`accountBalanceCents(ledger, 'cash')`). If a prior drift existed, the sale would carry it forward rather than heal it; the boundary hub would then reject the sale. It is a fragility, not a current inconsistency: no live path was found that creates the drift here.
- No invariant runs inside the sale itself; the guarantee is the per-tool-call hub, not the posting.

## Evidence

- source-verified: `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`; `src/farmbench/engine/markets.ts#sellSpotLot`; `src/farmbench/tools/registry/logistics.ts#logisticsToolEntries` (`settle_elevator`); `src/farmbench/runner/dispatcher.ts#invokeToolCore` lines 1618–1640.
- static-chain: `sell_spot` invoke → `sellSpotLot` → `postLedgerEntry` (cash debit / crop_sales credit) → returned state `finance.cashCents` → dispatcher `assertStateInvariants` → `assertLedger` cash equality.
