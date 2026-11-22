# Stage 8 — Settlement and evidence

The final question is whether the bumped price lands in cash, receivables, NAV or buyer standing, and whether a fixed-seed year demonstrates it. Settlement mechanics are real and balanced; the audit lens-specific evidence is not: no price-spike driver/counterfactual exists, and every committed fixed-seed year is unprofitable.

## What works

- `sellSpotLot` credits `cash` or `receivables`, debits `storage` for drying fees, credits `crop_sales`, updates `finance.cashCents` and reduces the sold lot (`src/farmbench/engine/markets.ts:423-501`). Each posting is balanced by `postLedgerEntry` (`:479-484`), so the bump translates into a real, auditable revenue line. [[lat.md/finance#Ledger]]
- `sell_spot` calls `recordSaleReputation` after settlement (`src/farmbench/tools/registry/markets.ts:539-543`), and `recordSaleReputation` adjusts the elevator's standing by 1–2 points (`src/farmbench/engine/reputation.ts:154-160`), so a higher-revenue spike sale can move buyer standing (via the ≥$500 gain tier at `:159`).
- NAV reads the ledger/finance state through `scoreFarmRun` / `computeNav` (`src/farmbench/engine/scoring.ts`; [[lat.md/scoring#NAV and outcomes]]) and `marketPrice` is also consumed by contract/lease/FSA valuations (`src/farmbench/engine/fsa.ts:73`, `src/farmbench/engine/programs.ts:1053`, `src/farmbench/engine/lease-engine.ts:558`), so the bump propagates beyond spot cash into several NAV inputs.
- Buyer terms are protected: `counterpartySalePriceCents` applies only a bounded ±5% reputation multiplier around the engine quote (`src/farmbench/engine/reputation.ts:61-64`), which cannot eclipse a 15% spike.

## What is broken or missing for an AI agent

- **F-08 — no profitable fixed seed.** `docs/reference/scripted-year-baseline.json` records profitCents −5,634,594 (seed 1), −5,100,325 (seed 2), −4,928,778 (seed 3), `profitable:false` on all three and `harvestedCropLots: 1`. `README.md:3-7` and [[lat.md/validity-evidence#Baselines]] state the shipped economics need external calibration and no profitability floor is enforced. Even a perfect spike play cannot make the published reference year profitable.
- **F-08 — no spike-specific evidence.** There is no price-spike lifecycle driver or counterfactual artifact: `docs/reference/` publishes only the generic `scripted-year-baseline.json`, and `PROFIT_OPPORTUNITIES`/`visibleProfitOpportunities` have no spike entry (`src/farmbench/engine/profit-opportunities.ts:16-300,526-540`). The audit cannot point to a committed run showing bumped proceeds.
- **F-01/F-03 — effect is conditional and diffuse.** Because only evening rolls bump and the bump covers all crops, any realized revenue difference cannot be attributed to a targeted event without new instrumentation; a stored lot whose `settledValueCents` exceeds the spiked quote can still realize book value (`src/farmbench/engine/market-sale-paths.ts:152-180`), partially masking the spike.
- **F-10 — runtime unreproducible.** The seed-1 dispatcher/driver probe could not run (EIO on `facade.ts`/`rng.ts`), so no fresh NAV/cash delta is reported here; all effect claims are source-verified caller chains plus the committed artifact. No probe result was invented.

## How to fix

1. Add a `price_spike_response` scenario/driver and a committed counterfactual artifact comparing bumped vs control NAV/cash for fixed seeds, with a per-crop price-bump trace from `state.events` through `market.pricesCents` to the `crop_sales` posting.
2. Rebalance fixed costs/yields and enforce a profitability floor in `scripts/check-reference-year.ts` and the V-gates so a profitable spike play is demonstrable.
3. Record a `bumpCentsPerBushel` reconciliation on the sale result and in `buildObservation`, so the realized spike premium is auditable end-to-end.

## Evidence

Source-verified: `engine/markets.ts:423-501`; `tools/registry/markets.ts:539-543`; `engine/reputation.ts:61-64,154-160`; `engine/scoring.ts`; `engine/fsa.ts:73`; `engine/programs.ts:1053`; `engine/lease-engine.ts:558`; `engine/market-sale-paths.ts:152-180`; `engine/profit-opportunities.ts:16-300,526-540`; `docs/reference/scripted-year-baseline.json`; `README.md:3-7`. Runtime probe unavailable (environment EIO), see folder README and F-10.
