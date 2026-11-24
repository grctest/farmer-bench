# Stage 6 — Execution (v4)

## Intended behavior

`prompts/44` §3.6 requires spot sales against graded lots, engine pricing, forward-offer reads and collection of what was sold.

## Current state

**Works (PFM-11 fixed).** Spot sales are engine-priced with grade/drying/shrink/friction and delivery enforcement; caller `priceCents` is rejected (`src/farmbench/tools/registry/markets.ts:162-316,546-577`; `src/farmbench/engine/markets.ts:376-502`). Forward/offers and collections are reachable through the markets and finance registries. No new v4 defect found on the primary sale path; the v3 execution probe (engine quote 472¢ settling at 448¢ effective) was not re-run in v4 — **source-verified, runtime not re-probed**.

**Broken/missing.** Execution is sound but disconnected from the forecast layer: PFM-01/PFM-02 mean no accuracy score can influence the sale day or price, so the agent times sales on report/bid reads alone. PFM-09 means active supply shocks do not adjust the counter-party sale price.

## Fix

Once PFM-01/02 land, let a bounded `forecastSkill` view scale a timing advisory; apply shock context at `counterpartySalePriceCents`.

## Verdict

Sale execution is intact and honestly priced; the missing link is upstream intelligence, not settlement.
