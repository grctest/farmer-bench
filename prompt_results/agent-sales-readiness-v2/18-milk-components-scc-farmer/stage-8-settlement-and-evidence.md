# Stage 8 — Settlement and evidence

Check: Does a fixed-seed 365-day year show the value landing in cash, receivables, NAV or buyer standing?

## What works

Money chain: herd SCC/components (`registry-livestock-sales.ts:942-953`) -> `milkComponentPricing`/`milkSettlementMultiplier` (`dairy-operations.ts:727,614`) -> `milkSettlementValueCents` (`:674`, applied `registry-livestock-sales.ts:987-990`) -> spoilage/dump deductions (`:995-1025`) -> `cash` or `receivables` ledger debit (`:1159-1201`) -> `recordSaleReputation` (`:1193-1212`). [[lat.md/scoring#NAV and outcomes]]

## Runtime boundary
No `--seed 1` dispatcher run was executed, so no observed cash/receivables figure is claimed. Verdicts rest on source-verified caller chains. The horizon is 365 days per `README.md:3-5` and `lat.md/season-workflows.md#Planning`; the published baseline in `docs/reference/scripted-year-baseline.json` is a no-op/scripted reproducibility artifact, not evidence for this lens.


## What is broken or missing for an AI agent

No additional stage-specific defect beyond the boundary and receipt gaps described above; see `findings-and-fixes.md` for severity-ranked items.

## How to fix

Add a seed-1 high-SCC vs low-SCC and cold-chain-broken vs intact counterfactual publishing paid cents/cwt and cash delta.

## Evidence

Source-verified by the cited file/symbol pairs and live-caller chains; no runtime dispatcher probe was executed.
