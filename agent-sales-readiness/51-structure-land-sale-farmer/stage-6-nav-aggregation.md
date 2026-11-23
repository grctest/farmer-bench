# Stage 6 — NAV aggregation

The persona needs to know whether the structures bucket in scored NAV is realizable through any tool. **The bucket is real and correctly aggregated, but it has no exit.** `collectRawSums` sums `structure.resaleValueCents` into both the holding and forced-liquidation NAV bases, with a 0.5 liquidation haircut; no dispatcher route removes a structure or converts that bucket to cash or receivables, so the mark is permanent book value rather than an obtainable price.

## What works

- `collectRawSums` is the single raw-price fold (`src/farmbench/engine/scoring.ts:325-392`): inventory `:330-338`, machinery `:339-342`, **structures `:343-346`**, livestock `:347-350`, and land from `landMarketValueCents` `:356,744-755`.
- `assembleNav` applies one rounded haircut per bucket (`:394-461`); structures at `:408` and in the total at `:424`. `navCore` (`:468-474`) is the only caller, feeding `computeNav` (`:477-482`) and forced liquidation with `FORCED_LIQUIDATION_HAIRCUTS.structures = 0.5` (`:497-512,500`) versus the par raw table (`:518-524,521`). [[lat.md/scoring#NAV and outcomes]]
- Reconciliation helpers keep the parts summing to the whole: `reconcileNavBreakdown` / `assertNavBreakdownReconciles` ([[lat.md/scoring#NAV and outcomes]]), so structure value is not dropped silently by scoring.
- The seed-1 probe reports `structures: 6500000` in both opening and terminal breakdowns, exactly the sum of the six starting structures in `scenario.ts:57-106`. `docs/reference/scripted-year-baseline.json:18-19` corroborates opening NAV 21,134,000 → terminal 21,374,167.

## What is broken or missing for an AI agent

- **F-01 — no realization path.** No tool handler removes an element of `state.structures` and credits cash/receivables; the only structure mutation tools are `repair_structure` (`machinery-repair.ts:280-337`) and construction tools (`crop-animal-expansion.ts:142`, `value-added-processing.ts:266-311`). The structures bucket therefore cannot be converted to the cash bucket by agent action.
- **F-01 — haircut is cosmetic for structures.** `FORCED_LIQUIDATION_HAIRCUTS.structures = 0.5` (`scoring.ts:500`) changes the reported basis but cannot be acted on: there is no forced-sale handler for structures, unlike machinery's `auctionSettlement` (`src/farmbench/engine/machinery.ts#auctionSettlement`) used by `sell_machine` (`machinery.ts:477-521`).
- **F-09 — the land bucket is a purchase-cost mark, not a market quote.** `landMarketValueCents` trusts `parcel.marketValueCents` (`scoring.ts:744-755`), which `buy_land` writes as `totalCents` including closing costs (`leases.ts:215,265`). It never follows a live price path, so NAV cannot anticipate a gain, and on sale the bucket is simply removed (`leases.ts:401-405`) while cash is whatever the caller supplied.
- **No NAV bucket for "structure sale proceeds".** A hypothetical structure sale would have to land in `cash` and be removed from `structures`; no seam reserves that reconciliation, and no test asserts it. [[lat.md/validity#Calibration and performance]]

## How to fix

- Implement `sell_structure` (Stage 2 fix) and assert with a property test that after a sale the structures bucket falls by the sold asset's `resaleValueCents` and cash rises by the engine quote, on both holding and forced-liquidation bases.
- Add a scored-driver scenario that buys and sells land and a structure, then publish its NAV breakdown in `docs/reference/` so the structures bucket demonstrably moves.
- Document whether `resaleValueCents` is a bid or an asking price, and align `FORCED_LIQUIDATION_HAIRCUTS.structures` with the realized quote produced by the new tool.

## Evidence

Source-verified: `scoring.ts:325-392,394-461,468-482,497-524,744-755`; `machinery-repair.ts:280-337`; `crop-animal-expansion.ts:142`; `value-added-processing.ts:266-311`; `machinery.ts#auctionSettlement,477-521`; `leases.ts:265,401-405`; `scenario.ts:57-106`; `docs/reference/scripted-year-baseline.json:18-19`. Seed-1 probe (successful) confirmed structures unchanged at 6,500,000. [[lat.md/scoring#NAV and outcomes]]
