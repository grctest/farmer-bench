# Stage 8 — Settlement and evidence

The final test is whether storage-quality value actually lands in cash/receivables/NAV/buyer standing across a full year. Cash plumbing is real; the storage-ageing contribution is not observable in committed evidence and seed 1 is unprofitable.

## What works

- Sale handlers post balanced ledger entries and recompute `finance.cashCents` from the posted ledger (`markets-tool-sell-spot.ts` settlement, `logistics.ts` elevator ticket, `registry-livestock-sales.ts:827-877`). [[lat.md/enterprise-economics#Chains and sale paths]]
- `settledLotPriceCents` applies the graded quote and reputation terms (`market-sale-paths.ts:109-177`), and `recordSaleReputation` (`reputation.ts:154`) changes standing after sales.
- `docs/reference/scripted-year-baseline.json` records completed 365-day runs with verified `profitable` flags and balanced-ledger mechanic scenarios; the reference check enforces bidirectional agreement (`scripts/check-reference-year.ts`). [[lat.md/validity-evidence#Baselines]]

## What is broken or missing for an AI agent

- The committed reference has one harvested crop lot and no storage-aging scenario; seed 1 is unprofitable (−470,673¢), so there is no committed proof that drying/aging changes cash.
- `profit-opportunities.ts` has a root-crop `storage` opportunity (`:60-61`) but no grain drying/aged-sale timing lever with `enablingTool`/prerequisite.
- Documentation drift: `README.md:3` and `lat.md/validity-evidence.md:11` quote different profit figures than the artifact (F-06 in this scenario).
- No runtime probe (F-07).

## How to fix

Add the timing counterfactuals from stage 7, a grain storage opportunity with enabling tool, and regenerate the profit prose from the artifact.

## Evidence

- `docs/reference/scripted-year-baseline.json` attempts + `mechanicScenarios`; `README.md:3`; `lat.md/validity-evidence.md:11`; `engine/profit-opportunities.ts:60-61`.
- Probe unavailable (F-07). [[lat.md/agent-readiness]]
