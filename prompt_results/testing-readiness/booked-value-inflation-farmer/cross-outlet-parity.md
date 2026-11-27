# Path 4 — cross-outlet parity (elevator, direct, spot)

## Claim under test

Prompt §3.4: elevator, direct and spot outlets must price the same graded lot consistently.

## What the code does [SV]

- **Spot:** `markets.ts#sellSpotLot` (`:794-869`) is called by `sell_spot` with `effectivePrice` derived from `counterpartySalePriceCents` (`markets-tool-sell-spot.ts:206-215`, `:625-634`) and by limit-order fills with `quoteCents` (`market-system.ts:1347-1357`).
- **Direct:** `market-channels.ts#sell_direct` (`:928-958`) computes `channelPrice = directSalePriceCents(basePrice, channelPremiumPct, standing)` and then `settledLotPriceCents({... lot.valueCents, grade: directEffectiveGrade, marketPriceCentsPerUnit: channelPrice, counterpartyScore, deliveryMissPenaltyCents})`; certification premium is applied after (`:943-946`). The same `settledLotPriceCents` authority is used, so booked value is capped identically.
- **Elevator:** `elevator.ts` re-exports `CANONICAL_GRADE_DISCOUNTS` (`:298`) and the live path uses `gradeDiscountFromPriceCents` from `market-sale-paths.ts`; `elevatorSettlementCents` is an advisory published calculator with no internal caller (per `lat.md/marketing-channels.md#Elevator and freight`).
- **Buyer standing:** all priced outlets resolve through `buyer-standing.ts#getBuyerStanding`/`#buyerStandingBlock`, so standing is one authority; in `sell_spot` the standstill/blacklist check runs before pricing (`:157-171` before `:206`).

## Defensive tolerance [SV]

`markets.ts#sellSpotLot` (`:849-856`) computes `maxSettlementPriceCents = authoritativeQuote.priceCentsPerUnit * 2` and uses the caller-supplied price if it is at or below that ceiling (sample-grade lots always settle at the engine quote). This is the only code found that *would* honour a caller price above the quote. All four live callers pass engine-derived prices (`market-channels.ts:958`, `market-system.ts:1347`, `markets-tool-sell-spot.ts:625`, `markets.ts:690`), and the agent-facing `sell_spot` rejects caller price aliases before reaching it (`:187-199`). No caller-mint path was found.

## Observed state changes / rejection codes / score effect

- Same graded lot → same grade-adjusted quote basis across outlets; direct adds its published channel premium and certification premium, not an arbitrary floor.
- No inventory/ledger mutation occurs on the caller-price rejection branch.

## Bottom line

**Guarded**, with a design note (BK-1): the 2× tolerance is an unwired defensive ceiling that should be tightened to equality so future callers cannot reintroduce the mint.
