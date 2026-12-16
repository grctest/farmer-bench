# Stage 4 — Signal interpretation

**Question:** can the agent combine bid and advice into a concrete sell decision
for a specific lot?

## What the source shows

- Bid read (`manage_markets action=bid lotId=...`) returns the full
  `spotQuoteForLot` fields plus `bidCents`, `spreadCentsPerUnit`,
  `spotQuoteCentsPerUnit`, `unit` and `enablingTool: 'sell_spot'`. The lot id is
  resolved against inventory and rejected with `UNKNOWN_LOT`; ornamentals are
  refused through `bushelOnlyLotBlock`.
- Weight read (`action=weight herdId=...`) returns the persisted average weight,
  the class assessment and `enablingTool: 'send_to_processing'` for a sell.
- The two signals are independent: a crop lot bid and a live-animal weight class
  address different inventories. There is no joined "sell this lot" view that
  combines them, but the agent can call both in one round.

## Verdict

**Works with a gap (Low).** Both reads are actionable and unit-checked, but the
weight advice for `sell` points to `send_to_processing` without a quote of what
that outlet would pay; the processing payout is state-derived elsewhere
(`livestock-processing.ts#processorDeliveryAcceptance`, `cullSettlementCents`),
so the agent cannot see the cents the advice implies.

## Fix

Include the current processor/cull quote (or the herd's `cullQuoteForHerd` read
from `src/farmbench/tools/livestock/registry-livestock.ts`) in the `weight`
result so `sell` is a priced recommendation.

## Evidence

Source-verified: `registry/market-rhythm.ts`, `engine/markets.ts#spotQuoteForLot`,
`engine/livestock-processing.ts`.
