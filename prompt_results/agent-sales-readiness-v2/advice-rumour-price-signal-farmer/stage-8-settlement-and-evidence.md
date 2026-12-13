# Stage 8 - Settlement and evidence

Does a fixed-seed 365-day year show the information advantage landing in cash,
receivables, NAV or buyer standing, or is the advice layer cosmetic?

**Verdict: Partially functional - the advice leg settles, the rumour leg does
not.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Advice cost | professional-fees debit, cash credit on a paid read | `src/farmbench/tools/registry/info-advice.ts:625-645` |
| Owner hours | charged against the daily budget | `src/farmbench/tools/registry/info-advice.ts:680-695` |
| Sale effect | bounded multiplier applied to the settled spot price | `src/farmbench/tools/registry/markets-tool-sell-spot.ts:697-715` |
| Standing effect | `standingEffect: 'none'` - advice never moves reputation | `src/farmbench/engine/market-advice.ts:414`, `:655` |
| Rumour effect | none; `stateChange: false`, not persisted, no consumer | `src/farmbench/engine/info-network.ts:200-216`, `src/farmbench/tools/registry/observe.ts:347-353` |

## Trace

The advice edge reaches cash through the sale price (up to ±1%) and costs cash
and owner hours up front, so a run can show a real net effect. Standing is
deliberately untouched. Rumours only appear as briefing text; an agent can act
on them only by choosing when to sell, and the engine does not connect a
rumour to any signal, reservation price or sale.

No dispatcher probe was run in this batch (`--seed 1` runtime not re-probed),
so the 365-day cash/NAV delta is not measured here.

## What works

- Advice cost and bounded price benefit both settle in the ledger.
- Buyer standing is not mutated by information purchases.

## What is broken

- Rumours have no settlement path at all (AR-1).

## Fix

Give rumours a persisted, referenceable signal (with the band as its published
error scale) so they can reach the same capped sale path as advice.

## Evidence class

source-verified (runtime effect not re-probed).
