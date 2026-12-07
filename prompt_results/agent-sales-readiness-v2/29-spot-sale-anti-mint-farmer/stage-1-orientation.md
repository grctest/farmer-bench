# Stage 1 - Orientation

Do `buildObservation` and the market reads surface lot IDs, grade and the live buyer bid before any sale?

## Evidence matrix

| Item | Source symbol | Evidence class | Result |
|---|---|---|---|
| Saleable lots with id, crop, unit, grade | `buildSalesObservationSlices` [[src/farmbench/engine/observe-views.ts#buildSalesObservationSlices]] (lines 776-872) | source-verified | Works |
| Live buyer bid | `spotQuoteForLot` [[src/farmbench/engine/markets.ts#spotQuoteForLot]] called at observe-views.ts:823; `counterpartySalePriceCents` at markets-tool-sell-spot.ts:266 | source-verified | Works |
| Enabling tool on each lot | observe-views.ts:870 (`enablingTool: 'sell_spot'`) | source-verified | Works |
| Moisture/dockage preview | observe-views.ts:816-866 (`moistureSettlementPreview`, `elevatorDockagePreview`) | source-verified | Works |

## Trace

- Observation filters positive-quantity lots, sorts by id and caps at `SALES_SLICE_LIMIT` (observe-views.ts:789-792).
- Each slice carries `lotId`, `cropId`, `quantity`, `unit`, `grade`, `basePriceCentsPerUnit`, `gradeDiscountRate`, `buyerStandingMultiplier`, `netQuoteCentsPerUnit`, plus the authoritative `spotQuoteCentsPerUnit`/`spotQuoteSource` from `spotQuoteForLot` (observe-views.ts:834-872).
- The bid the agent sees uses the same blended buyer standing the sale handler uses (observe-views.ts:783-787), so a post-miss quote matches settlement.

## What is broken/missing

Nothing blocking. Orientation is complete for a spot sale: an agent can pick a lot, see grade and quote, and knows `sell_spot` is the enabling tool.
