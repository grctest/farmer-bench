# Stage 8 — Settlement and evidence: does pulse value land anywhere real?

## What the docs promise

`lat.md/scoring.md#NAV and outcomes`: NAV is the single source of truth, with
holding and forced-liquidation bases. `lat.md/validity.md`: a real effect is
probe-backed, not cosmetic. `lat.md/provenance-integrity.md`: every publication
claim can be re-derived from bytes.

## What lands where

| Channel | Pulse effect | Evidence |
|---------|--------------|----------|
| Cash | Real at sale: 46,000c gross / 45,885c net on a 100-bu day-1 corn sale | `probes/probe-spot-sale.ts` |
| Buyer standing | Real: elevator 50 → 51 after a sale | same probe |
| Receivables | Real for deferred-pay contracts; spot is cash | `marketing-contracts.ts#settleDueForwardContracts` |
| NAV | Only on sale or contract settlement: inventory is carried at book (`scoring.ts#collectRawSums` sums `lot.valueCents`), so the seasonal path does not mark NAV while grain is stored | `scoring.ts`, `probe-pulse-sale.ts` |
| Forward/HTA/futures | Full pulse transmissible (contract price is state-derived and not book-capped) | `marketing-contracts.ts` 1279-1297, `markets.ts#futuresMarkPriceCents` |

## 365-day evidence

- `probes/probe-market-path.ts` walks all 365 evening closes at seed 1:
  deterministic, mean-reverting (lag-1 0.8836), corn range 389-514c around a
  454.2c mean.
- `probes/probe-pulse-sale.ts` settles real sales at the same seed: the
  harvest-window quote pays 403c/bu while the strongest quote day (514c) still
  pays only 460c because of the book cap.
- The committed reference artifact `docs/reference/scripted-year-baseline.json`
  records three full 365-day scripted attempts (seeds 1/2/3) at profit
  −23,045,970 / −27,508,202 / −16,597,981 cents. It predates the single-mode
  migration (it declares `ruleset: "standard"`), and I did not run
  `reference:check`, so treat it as committed context rather than fresh proof.

## What is broken / missing

1. **The committed "pulse_grain_sale" mechanic scenario does not time a
   pulse.** `src/farmbench/runner/scripted.ts` `SALES_MECHANIC_SPECS` creates a
   lot, advances exactly two phases (morning→afternoon→evening) and sells on
   day 1, where the seasonal factor is ~1.0001. It proves a grain sale settles,
   not that selling into a pulse pays.
2. **The committed "limit_order_fill" scenario never fills.** It only calls
   `place_limit_order` (with an absurd 50,000c limit) and stops; the artifact
   records `targetValueFlowCents: 0` and a single `place_limit_order` code.
   The Night fill path is not exercised by the reference evidence.
3. **No committed pulse-timing counterfactual.** The 120 published lenses
   (`lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`) price other
   seams; none isolates "sell at pre-harvest pulse vs. fixed day". The claimed
   edge has no reproducible artifact.
4. **NAV does not mark the path.** Because inventory is at book, an agent that
   holds grain through a rally sees no NAV improvement until it sells, and
   then only up to book. The pulse is not reflected in the score while held.
5. **No fixed-seed evidence that the persona is profitable.** The scripted
   attempts are all unprofitable; the pulse scenario's profit is dominated by
   lot book vs. quote, not seasonality.

## Fix

- Extend `pulse_grain_sale` to advance the market to a documented pulse day
  (or open the state on that day's close) before selling, and assert the
  realized price differs from the neutral-day price.
- Extend `limit_order_fill` through a Night so the fill actually posts, and
  assert a non-zero `targetValueFlowCents`.
- Add a paired lens (same opening, one arm sells at the pre-harvest peak day,
  the other at harvest) through the declarative `LensCounterfactualSpec` and
  regenerate the reference artifact with `bun run reference:year`.
- Reconcile the book-cap decision from finding F1 before claiming the persona
  can profit from rallies.
