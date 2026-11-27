# Stage 8 — Settlement and evidence

The final test is whether component/SCC/spoilage value lands in cash, receivables, NAV or buyer standing over a full 365-day year. The plumbing is real; committed evidence for a milk sale is absent and seed 1 is unprofitable.

## What works

- `sellLivestockProduct` posts a balanced ledger entry: `cash` (or `receivables` for scheduled pickup) debited, `inventory` credited for book value, `livestock_sales` balancing (`:827-867`), then recomputes `finance.cashCents` from the ledger and calls `recordSaleReputation(state, 'processor', revenueCents)` (`:877-891`). [[lat.md/enterprise-economics#Chains and sale paths]]
- `scoreFarmRun` (`scoring.ts:718`) values cash/receivables/inventory into NAV, so a milk premium reaches the scored outcome.
- `docs/reference/scripted-year-baseline.json` verifies 365-day runs and balanced-ledger mechanic scenarios for seeds 1–3, with `profitable` flags checked against recomputed profit (`scripts/check-reference-year.ts`). [[lat.md/validity-evidence#Baselines]]

## What is broken or missing for an AI agent

- No mechanic scenario or committed artifact exercises a `sell_product milk` sale with components/SCC/spoilage, so the persona's value flow is source-verified but not runtime-attested (F-05).
- Seed 1 is unprofitable (−470,673¢); one harvested crop lot, no dairy lot count published.
- `processor` standing is written but never consulted by the milk quote, so a consistent high-quality milk check cannot improve terms (F-06).
- No runtime probe (F-08).

## How to fix

Add a seed-1 `milk_quality_check` mechanic scenario varying fat/protein/SCC and tank temperature, asserting cash/receivables deltas and the `milkGrade` label; commit its hash to the baseline.

## Evidence

- `src/farmbench/tools/livestock/registry-livestock-sales.ts:827-891`; `engine/scoring.ts:718`; `docs/reference/scripted-year-baseline.json` attempts + mechanicScenarios.
- Probe unavailable (F-08). [[lat.md/validity-evidence#Baselines]]
