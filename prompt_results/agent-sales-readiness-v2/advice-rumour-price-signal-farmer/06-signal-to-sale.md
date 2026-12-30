# 06 — Signal-to-sale: can the agent act on a signal and realize a different price?

**Requirement:** a delivered advice signal must be actionable and must change the settled sale price.

## What works (runtime-probed, seed 1)

The full loop is real and settles through the engine quote:

1. Day 1 morning: buy `market_analyst` / `price` / `corn`. Response stages `signalRef: signal:advice:market_analyst:price:0:1:corn`, `dueAt: day 2`, `decisionUsable: false`.
2. Advance two days: the night pass delivers the signal. At day 3 morning `extendedSystems.infoNetwork.deliveredSignals[signalRef]` exists with `value: 454.54`, `observedAt: day 2`, `expiresAt: day 4`, `signalExpiry: day 5`, `capBps: 100`, `standingEffect: 'none'`. Evidence: `probes/probe-signal-to-sale.seed1.out` (`DELIVERY`).
3. Day 3 evening: live corn quote is 458 c/bu. Two identical sessions (same state, same probed 1,000 bu lot) called `sell_spot` with and without the `signalRef`:
   - control (no signal): `effectivePriceCentsPerUnit: 458`, `cashDelta: 456,855`.
   - guided (`signalRef`): `effectivePriceCentsPerUnit: 455`, `advicePriceMultiplier: 0.9924`, `capBps: 100`, `cashDelta: 453,862`.
   - observed price delta: −3 c/bu; cash delta difference: −2,993 c.
   Evidence: `probes/probe-signal-to-sale.seed1.out` (`SALE_COMPARISON`).

So the advice layer is **not cosmetic**: a fresh delivered price signal changes the engine-adjusted spot price and the ledger cash posting. In this seed the noisy read was below the sale-day quote, so the bounded adjustment moved the sale against the seller; the mechanism is bidirectional and capped at ±100 bps by `ADVICE_SALE_PRICE_CAP_BPS` (`src/farmbench/engine/market-advice.ts#adviceSalePriceMultiplier` → `adviceBoundedMultiplier`).

4. The sale memo records the signal reference (`adviceSaleMemo`: `signal=<ref> topic=price value=<v>±<band>`), so the evidence is traceable in the ledger (`src/farmbench/engine/market-advice.ts#adviceSaleMemo`; consumed by `markets-tool-sell-spot.ts#sellSpotToolEntries`).

## What is broken or missing

### Delivered signal is pruned from the live observation (Medium)

`get_observation` does not show the delivered signal. `buildSalesObservationSlices` computes `adviceSignal = adviceSignalView(state)` and sets `slices.marketing` with `enablingTool: 'sell_spot'`, but `boundSalesSlices` applies a 900-char budget and prunes `marketing` second:

- `src/farmbench/engine/observe-views-slices.ts#SALES_SLICE_CHAR_BUDGET` = 900
- `src/farmbench/engine/observe-views-slices.ts#SALES_SLICE_PRUNE_ORDER` = `['buyerTerms', 'marketing', 'contracts', ...]`
- `src/farmbench/engine/observe-views-slices.ts#SALES_SLICE_FLOOR` does not include `marketing`.

Observed on seed 1 at day 3 morning after delivery:

- `stateLastPriceSignal` (via `adviceSignalView`) is populated with the delivered signal;
- `get_observation().sales` keys are only `['saleableLots', 'gradeDiscountLadder', 'assetSales', 'elevator']`;
- `marketing` is absent;
- the unbounded slice has `marketing` present and a total of 13,087 JSON chars vs the 900-char budget.
Evidence: `probes/probe-observation-surface.seed1.out`.

Consequence: the agent can still act by remembering the `signalRef` and passing it to `sell_spot`, and can re-read the delivered signal with `get_advice {signalRef}`; but it cannot discover the newly-usable signal or the `enablingTool: 'sell_spot'` pointer from the observation. Fix in `findings-and-fixes.md` F1.

### No delivery alert (Low)

`pendingAdvice` disappears without a notice; see `03-advice-observation.md` and F3.

## Verdict for this stage

**Works, with an observability defect.** The signal is real and changes settlement; the live observation does not surface the delivered signal.
