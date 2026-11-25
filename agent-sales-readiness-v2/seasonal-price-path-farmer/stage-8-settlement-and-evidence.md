# Stage 8 — Settlement and evidence

A fixed-seed 365-day year must show pulse-timed proceeds actually landing in cash, receivables, NAV or buyer standing, with a counterfactual proving the timing edge.

## What works

- `sellSpotLot` (`markets.ts:567-681`) debits `cash` or `receivables`, credits `crop_sales`, charges drying to `storage`, consumes the exact lot and posts a balanced ledger entry; `recordSaleReputation` (`reputation.ts:154-161`) raises buyer standing; NAV reads cash/receivables through `buildObservation` (`observe.ts:1273`) and `scoreFarmRun`. `[[lat.md/finance#Ledger]]`, `[[lat.md/scoring#NAV and outcomes]]`
- The committed baseline now proves real settlement: `docs/reference/scripted-year-baseline.json:47-74` shows `pulse_grain_sale` seed 1 with `sell_spot: OK`, `targetAccount:'cash'`, `targetValueFlowCents:50000`, `ledgerBalanced:true`; sale proceeds are also visible in other mechanic scenarios (e.g. grade/moisture `43,691c`).
- Published reference profit flags are bidirectionally verified (`README.md:3-5`; `[[lat.md/validity-evidence#Baselines]]`): seed 1 −470,673c unprofitable, seeds 2/3 +883,993c/+1,511,275c profitable — v1's "all three seeds lose ~$50k" is no longer true.

## What is broken or missing for an AI agent

- `pulse_grain_sale` calls only `end_phase` twice then `sell_spot` on a synthetic lot (`runner/scripted.ts:1013-1028`); it is **not** a pulse-vs-immediate counterfactual and never reads `get_market_prices`. The main driver sells the first harvested lot unconditionally (`scripted.ts:685-733`).
- No `seasonal_price_path` driver/scenario or NAV band exists in `docs/reference/`; seed 1 remains unprofitable and only one crop lot settles per seed (`baseline.json:14-44`).
- Limitations on realized price (Stage 6) mean even a perfect timing policy could be neutralized by lot book value.

## How to fix

- Add a `seasonal_price_path` driver that observes the close, holds until a documented pulse, and sells; publish a seed-1 NAV band and a same-lot pulse-vs-immediate counterfactual (delta cash, friction and shrink included).
- Echo the pricing source in the sale result so a regression that reverts to book-value pricing is detectable.

## Evidence

- `markets.ts:567-681`; `reputation.ts:154-161`; `observe.ts:1273`; `scoring.ts#scoreFarmRun`; `runner/scripted.ts:685-733,1013-1037`; `docs/reference/scripted-year-baseline.json:14-74`.
- Probe unrun (EIO on bun reading `cli/commands/verify-bundle.ts` and `catalog/loader.ts`); all evidence is source-verified or from the committed artifact.
