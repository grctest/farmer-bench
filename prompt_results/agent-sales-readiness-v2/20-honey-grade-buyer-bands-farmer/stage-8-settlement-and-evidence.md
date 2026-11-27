# Stage 8 — Settlement and evidence

The final test is whether honey grade and standing value land in cash/receivables/NAV/buyer standing across a full year. The sale settlement is real; committed evidence for a honey sale is absent and seed 1 is unprofitable.

## What works

- `sellLivestockProduct` posts a balanced ledger entry: `cash` (or `receivables` with scheduled pickup) debited, `inventory` credited for book value, `livestock_sales` balancing (`registry-livestock-sales.ts:827-867`), then recomputes `finance.cashCents` and calls `recordSaleReputation(..., 'processor', revenueCents)` at `:877`. [[lat.md/enterprise-economics#Chains and sale paths]]
- `scoreFarmRun` (`scoring.ts:718`) folds cash/receivables/inventory into NAV; `environmentalQualityBreakdown` also prices stored honey grade into NAV (`scoring.ts:345`) per [[lat.md/environmental-systems#Environmental readiness integration]].
- The committed artifact verifies 365-day runs and balanced-ledger mechanic scenarios with `profitable` flags checked against recomputed profit (`scripts/check-reference-year.ts`). [[lat.md/validity-evidence#Baselines]]

## What is broken or missing for an AI agent

- No honey-sale mechanic scenario or honey lot count in `docs/reference/scripted-year-baseline.json`; seed 1 is unprofitable (−470,673¢), so the grade/standing edge is source-verified but not runtime-attested.
- Standing improves buyer terms one-way through the gate premium (`apiary-quality.ts:837`, applied at `registry-livestock-sales.ts:707`), but `recordSaleReputation` writes to the generic `processor` counterparty rather than an apiary buyer, so honey sales do not feed back into `buyerStanding`.
- Profit prose in `README.md:3` / `lat.md/validity-evidence.md:11` differs from the artifact figures (F-07).
- No runtime probe (F-08).

## How to fix

Add a seed-1 honey grade/standing counterfactual with cash deltas, link honey sale outcomes to apiary standing counters, and regenerate profit prose from the artifact.

## Evidence

- `src/farmbench/tools/livestock/registry-livestock-sales.ts:827-877`; `engine/scoring.ts:345,718`; `docs/reference/scripted-year-baseline.json`; `README.md:3`; `lat.md/validity-evidence.md:11`.
- Probe unavailable (F-08). [[lat.md/validity-evidence#Baselines]]
