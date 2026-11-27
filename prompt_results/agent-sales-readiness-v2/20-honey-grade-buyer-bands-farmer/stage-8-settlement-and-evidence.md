# Stage 8 — Settlement and evidence

Check: Does a fixed-seed 365-day year show the value landing in cash, receivables, NAV or buyer standing?

## What works

Value chain: hive grade (`apiary-quality.ts:123`; `registry-apiary-harvest.ts:226-250`) and band premium (`apiary-quality.ts:457-509,867-897`; `registry-livestock-sales.ts:860-882`) -> `productQualityMultiplier` and gate multiplier (`:530-538,975-982`) -> cash/receivables ledger (`:1159-1201`) -> `recordSaleReputation` (`:1193-1212`). [[lat.md/scoring#NAV and outcomes]]

## Runtime boundary
No `--seed 1` dispatcher run was executed, so no observed cash/receivables figure is claimed. Verdicts rest on source-verified caller chains. The horizon is 365 days per `README.md:3-5` and `lat.md/season-workflows.md#Planning`; the published baseline in `docs/reference/scripted-year-baseline.json` is a no-op/scripted reproducibility artifact, not evidence for this lens.


## What is broken or missing for an AI agent

No additional stage-specific defect beyond the boundary and receipt gaps described above; see `findings-and-fixes.md` for severity-ranked items.

## How to fix

Publish a seed-1 A-grade/preferred vs processing/watch counterfactual with the cash delta and the capacity refusal recorded.

## Evidence

Source-verified by the cited file/symbol pairs and live-caller chains; no runtime dispatcher probe was executed.
