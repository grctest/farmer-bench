# Settlement

## Scope

Are final moisture and heat damage reflected in delivered bushels and revenue?

## Evidence

- `source-verified`
- `runtime-probed` (`probes/probe-settlement.seed1.ts`)

## What works

- `spotQuoteForLot` (`src/farmbench/engine/markets.ts:860`) prices the lot through
  `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:645`), which applies
  the catalog-derived wet-lot drying fee and scale shrink from
  `wetLotSettlementAdjustment` (`src/farmbench/engine/market-sale-paths.ts:495`).
- `sell_spot` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:123`) settles that
  quote into the ledger; the moisture shrink is `paidQuantity < grossQuantity`, the drying
  fee is an explicit `dryingFeeCents`, and the dry-basis paid price is the effective quote.
- Grade changes (including `heat_damaged`) flow through `effectiveGradeForLot`
  (`src/farmbench/engine/drying.ts:1474`) into the payable price.
- `grainGradeAfterDrying` (`src/farmbench/engine/crop-quality.ts:2996`) upgrades the grade
  when aeration/drying brings moisture back inside the band.

## Runtime numbers (seed 1, 1,000 bu corn, `sell_spot`, day 300 evening)

| Lot | Effective price/bu | Grade | Paid bu | Scale shrink | Drying fee | Net cash |
|---|---|---|---|---|---|---|
| 22 % moisture | 437 c | grade_2 | 905.5 | 94.5 bu (9.45 %) | 42,000 c | **352,799 c** |
| 15 % moisture | 437 c | grade_2 | 1,000 | 0 | 0 | **435,907 c** |
| 12 % moisture | 437 c | grade_2 | 1,000 | 0 | 0 | 435,907 c |
| 15 % `heat_damaged` (0.15 share) | 322 c | heat_damaged | 1,000 | 0 | 0 | **321,195 c** |
| 15 % grade_1 | 460 c | grade_1 | 1,000 | 0 | 0 | 458,850 c |

- Moisture is financially consequential: drying a wet lot from 22 % to 15 % before sale
  adds **83,108 c** of net cash (avoiding 94.5 bu shrink + 42,000 c drying fee).
- Heat damage is consequential *if it is ever applied*: the 15 % `heat_damaged` lot loses
  **114,712 c** (26.3 %) against the same lot at `grade_2`, entirely through the grade
  multiplier — no separate dockage line needed.
- Grade 1 at 15 % is 460 c vs 437 c for grade 2, so grade is a real premium.

## What is broken or missing

- Settlement of moisture requires the agent to pass `quantity` to `sell_spot`; an omitted
  quantity yields `INVALID_SALE: sale quantity must be finite and positive`
  (`assertSaleAmounts`, `src/farmbench/engine/markets.ts:1155`). Probe: `sell_spot` with
  only `lotId` failed with message `sale quantity must be finite and positive` until
  `quantity: 1000` was added; the error does not name the missing field. Severity: Low
  (schema should mark `quantity` required for a lot sale).
- All settlement is driven by catalog moisture bands; the 12 % sale settles identically to
  15 % (no over-dry premium/dock), so over-drying has no direct sale-side penalty beyond
  the fuel spent. This is consistent with the clean-heat path being unreachable (finding 1).

## How to fix

- Add `required` / a clear validation message for `quantity` on `sell_spot`
  (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:257`) when `lotId` is supplied;
  or default to the lot's remaining quantity and return the resolved value.
- Once finding 1 is fixed (over-ceiling drying reachable), the existing `heat_damaged`
  grade pricing above already carries the dockage to settlement — no extra settlement
  work is needed.
