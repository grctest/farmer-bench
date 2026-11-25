# Stage 8 — Settlement and evidence

The terminal question is whether PHI, mold and residue penalties land in cash, receivables, NAV or buyer standing. In source they do: sample grade lowers the sale price, failed residue tests fine cash and cut standing, and traceability rejects processed sales. The committed artifact confirms a grade/moisture mechanic settles real cash, but no seed is profitable and the published prose drifts from the artifact.

## What works

- `sell_spot` settles flagged lots at the grade-adjusted price and updates elevator standing (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:398-427,468-493`). [[lat.md/enterprise-economics#Chains and sale paths]]
- Residue failure posts a `fines`/`cash` ledger entry and reduces `counterpartyStanding['livestock_buyer']` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:378-420`), so the penalty reaches cash and standing, not just a notice. [[lat.md/compliance-trade#Food safety]]
- `docs/reference/scripted-year-baseline.json` records `grade_moisture_settlement` with `outcome: completed` and positive target cash flow, and full-year seeds −470,673 / +883,993 / +1,511,275 with `profitable:false/true/true`. [[lat.md/validity-evidence#Baselines]]

## What is broken or missing for an AI agent

- **F-07 — no profitable seed / prose drift.** `README.md:3` and [[lat.md/validity-evidence#Baselines]] quote −478,835 / +945,707 / +1,469,650 instead of the artifact values; no compliance-penalty driver publishes a score band.
- **F-04:** cash only reflects the sample haircut when `premiumSignalled` is false, so an artifact-level claim that "downgraded lots pay less" is not universally true.
- **F-05:** residue penalties are observable only after committing to a sale, so the agent cannot reconcile expected versus realized penalty before acting.

## How to fix

- Publish a compliance counterfactual with cash/grade/standing deltas and regenerate README/CHANGELOG/lat prose from the committed artifact.
- Unify sample-grade pricing so flagged lots always pay the haircut, and expose a pre-sale residue preview. [[lat.md/validity#Publication gates]]

## Evidence

Source-verified: `markets-tool-sell-spot.ts:398-427,468-493`; `registry-livestock-sales.ts:378-420`; `docs/reference/scripted-year-baseline.json`; `README.md:3`. Runtime seed-1 probe unavailable (EIO), see folder README.
