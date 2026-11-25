# Stage 8 — Settlement and evidence

The final test is whether shell-quality value lands in cash/receivables/NAV/buyer standing over a full year. The sale plumbing is real; the committed evidence does not isolate the egg contribution and seed 1 is unprofitable.

## What works

- Egg sales post balanced ledger entries and recompute cash from the ledger (`registry-livestock-sales.ts:827-877`); `recordSaleReputation` changes processor standing after the sale (`:877`), and `scoreFarmRun` (`scoring.ts:718`) folds cash/receivables/inventory into NAV. [[lat.md/enterprise-economics#Chains and sale paths]]
- The committed artifact verifies 365-day runs and balanced-ledger mechanic scenarios with `profitable` flags checked against recomputed profit (`scripts/check-reference-year.ts`). [[lat.md/validity-evidence#Baselines]]

## What is broken or missing for an AI agent

- No egg-sale scenario or egg lot count appears in `docs/reference/scripted-year-baseline.json`; the one harvested crop lot and seed-1 loss (−470,673¢) provide no persona-pure evidence.
- `processor` reputation is written but not read by the egg quote (`registry-livestock-sales.ts:701-709`), so consistent shell quality cannot improve terms.
- Profit prose in `README.md:3` / `lat.md/validity-evidence.md:11` differs from the artifact figures (F-06).
- No runtime probe (F-07).

## How to fix

Add an egg-sale mechanic scenario with shell-quality pairs, expose processor standing in the quote, and regenerate prose from the artifact.

## Evidence

- `src/farmbench/tools/livestock/registry-livestock-sales.ts:827-877`; `engine/scoring.ts:718`; `docs/reference/scripted-year-baseline.json`; `README.md:3`; `lat.md/validity-evidence.md:11`.
- Probe unavailable (F-07). [[lat.md/marketing-channels#Direct channels]]
