# Stage 7 — Decision

Does reweighted advice change a real `plant_field` or `spray_field` work order?

**There is no reweighting to propagate, so no.**

- `advisorAdvice`'s weight affects prose only (04-weighting-change.md).
- `get_advice` paid reads can affect decisions through other mechanisms - a price signal
  can move a `sell_spot` quote inside `ADVICE_SALE_PRICE_CAP_BPS`, and weather signals are
  consumed by work-order gates (`tools/registry/info-advice.ts` description, lines
  272; `engine/market-advice.ts#adviceSaleDecision`) - but none of those reads the standing
  band.
- `plant_field`/`spray_field` admission depends on phase, state, machinery, operator,
  inventory and cash (`runner/dispatcher.ts:1026-1260`; `tools/registry/field-work.ts`),
  never on advice weight.
- `get_advice` reports `standingEffect: 'none'` for exactly this reason
  (`info-advice.ts:340`, `744`).

## Assessment

A fixed-seed agent that follows the advice text could plant or spray differently because the sentence changes ("confirm credit headroom" vs "prioritize repayment"), but that is an LLM-mediated text effect, not a modeled weighting, and it cannot be attributed to a trust mechanism. No deterministic probe can demonstrate it, and none exists.

**Runtime not re-probed.**
