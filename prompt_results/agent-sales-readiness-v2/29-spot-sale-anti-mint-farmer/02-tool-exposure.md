# Stage 2 — Tool exposure

Question: is `sell_spot` registered, routed by the dispatcher and callable from a fixed-seed run?

## What works

- **source-verified** `sell_spot` is defined in `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`
  and included in the markets tool entries (`src/farmbench/tools/registry/markets.ts`), which are
  spread into the tool grid consumed by the dispatcher.
- **source-verified** The handler accepts a real lot/crop/quantity, runs pre-sale audits
  (`preAuditState` is returned on refusal), and returns either a block envelope or a settled state.
- **source-verified** The same registry exposes `settle_elevator`, `sign_marketing_contract` and the
  specialty tools, so the spot path is not an isolated alias.
- **source-verified** `sell_spot` calls the engine `sellSpotLot` when a lot is resolved
  (`markets-tool-sell-spot.ts:769`), and `sellSpot` only when no lot id is given.

## What is missing for an agent

- **source-verified** The schema is generated from the tool-catalog manifest plus fallbacks
  (`schemaWithExtraArgs`), so `priceCentsPerUnit` is accepted by the schema even though it is ignored;
  the tool result reports it in `ignoredArgs` but does not refuse the call. "Strip or reject" is
  therefore "accept and ignore", which is safe but not an error naming an enabling tool.

Fix: reject a non-zero caller price with `INVALID_SALE` and `enablingTool: get_market_prices`, or
document the ignore behavior as the contract.
