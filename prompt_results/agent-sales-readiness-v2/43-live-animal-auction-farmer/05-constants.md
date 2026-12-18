# Stage 5 — Published constants

Question: are `AUCTION_BASE_COMMISSION_BPS` and `AUCTION_RESERVE_FRACTION` actually consumed by the
sale path?

| Constant | Value | Definition site | Live consumer | Verdict |
|---|---|---|---|---|
| `AUCTION_BASE_COMMISSION_BPS` | 200 | `src/farmbench/engine/livestock-processing.ts:45` | `auctionFeeSchedule` (`:549`) → auction branch `feeSchedule` (`registry-livestock-depth.ts:388`) and sell path (`registry-livestock.ts:2816`) | **Consumed.** Commission 11c on the 538c probe = `round(538×200/10000)`. |
| `AUCTION_YARDAGE_CENTS_PER_HEAD` | 150 | `livestock-processing.ts:48` | `auctionFeeSchedule` (`:555`) → same two callers | **Consumed.** Probe yardage 150c/head. |
| `AUCTION_BID_SPREAD_FRACTION` | 0.16 | `livestock-processing.ts:42` | `auctionSpreadFractionForState` (`:466`, live ring) and `auctionBidsFromPrice` (`:1186`, quote) | **Consumed.** Probe `appliedBidSpreadFraction` 0.136 at standing 70. |
| `AUCTION_RESERVE_FRACTION` | 0.85 | `src/farmbench/tools/livestock/registry-livestock-depth.ts:89` (**module-private, not exported**) | reserve computation (`registry-livestock-depth.ts:421-423`) | **Consumed but self-defeating** (see below). |
| `AUCTION_SHRINK_PCT` | 2.5 | `registry-livestock-depth.ts:88` (module-private) | `auctionSale({shrinkPct})` (`:430`) | **Consumed.** Probe shrink 13c = `round(538×2.5%)`. |

## The reserve fraction

`AUCTION_RESERVE_FRACTION` is consumed:

```ts
const reserveCentsPerHead = Math.round(
  welfareAdjustedAuctionBaseCentsPerHead * AUCTION_RESERVE_FRACTION,
);
```

but the same `welfareAdjustedAuctionBaseCentsPerHead` centres the bid ladder
(`auctionBidsForState` → `auctionBidsAtSpread`). With `AUCTION_BID_SPREAD_FRACTION = 0.16` and
`auctionSpreadFractionForState ≤ 0.16`, the lowest possible bid is `base × (1 − 0.5×0.16) = 0.92 × base`,
which is always above `0.85 × base`. The reserve therefore cannot reject any ladder the ring produces.
That is documented further in [06-reserve-failure.md](06-reserve-failure.md).

Two further mismatches:

- The docs (`lat.md/tool-plumbing.md`) call `AUCTION_RESERVE_FRACTION` "0.85 of book value" and
  "engine-owned". It is neither: it is a private local in the tool registry, and it is 0.85 of the
  catalog-derived *bid centre*, not of the herd's ledger book value. Probe: herd book is 800c/head,
  winning bid 538c, reserve ≈ 457c → the reserve clears at 57% of book.
- Because it is not exported, no quote, observation or lens can show the same reserve without
  re-deriving it, which is how orientation ended up with no reserve guidance.

## Verdict

Commission, yardage, shrink and spread constants are genuinely consumed. The reserve fraction is
consumed but is defined in the wrong layer, described inaccurately, and set so low relative to the
ladder that it can never fail.

## Fix

- Move `AUCTION_RESERVE_FRACTION` and `AUCTION_SHRINK_PCT` beside the other auction constants in
  `src/farmbench/engine/livestock-processing.ts` and export them.
- Base the reserve on the persisted book basis (`herd.valueCents / herd.head`) or accept an
  agent reserve bounded by a published band; return the applied reserve in `AuctionResult`.
- Update `lat.md/tool-plumbing.md` so "book value" is not claimed when the code uses the bid centre.
