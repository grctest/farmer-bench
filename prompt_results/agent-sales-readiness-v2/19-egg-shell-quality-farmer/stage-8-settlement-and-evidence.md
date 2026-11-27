# Stage 8 — Settlement and evidence

Check: Does a fixed-seed 365-day year show the value landing in cash, receivables, NAV or buyer standing?

## What works

Quality-to-cash chain: flock shell (`registry-livestock-sales.ts:213-230`) and housing (`:240-254`, from `housing.ts:288`) -> `productQualityMultiplier` + `eggHousingPremium` (`:530-538,975-982`) -> ledger debit to `cash`/`receivables` (`:1159-1201`) -> buyer standing (`:1193-1212`). [[lat.md/scoring#NAV and outcomes]]

## Runtime boundary
No `--seed 1` dispatcher run was executed, so no observed cash/receivables figure is claimed. Verdicts rest on source-verified caller chains. The horizon is 365 days per `README.md:3-5` and `lat.md/season-workflows.md#Planning`; the published baseline in `docs/reference/scripted-year-baseline.json` is a no-op/scripted reproducibility artifact, not evidence for this lens.


## What is broken or missing for an AI agent

No additional stage-specific defect beyond the boundary and receipt gaps described above; see `findings-and-fixes.md` for severity-ranked items.

## How to fix

Publish a seed-1 shell/housing counterfactual under `lat.md/validity-evidence#Counterfactual lens harness`, and make the fixture use the same premium authority as settlement.

## Evidence

Source-verified by the cited file/symbol pairs and live-caller chains; no runtime dispatcher probe was executed.
