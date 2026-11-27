# Stage 8 — Settlement and evidence

Check: Does a fixed-seed 365-day year show the value landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## What works

Penalty-to-money chain: violation flags (`crop-completion.ts:1698-1719,2230`; `drying.ts:751`; `food-safety.ts:132`) -> `sample` grade or sale gate -> `qualityAdjustedPriceCents`/`settledLotPriceCents` (`market-sale-paths.ts:158,205`) -> `spotQuoteForLot` (`markets.ts:763`) -> `sell_spot`/`sellLivestockProduct` -> cash/ledger (`markets.ts:857-910`; `registry-livestock-sales.ts:1159-1212`) -> NAV credit buckets (`scoring.ts:316-328`). [[lat.md/scoring#NAV and outcomes]]

## Runtime boundary
No `--seed 1` dispatcher run was executed, so no observed cash/receivables figure is claimed. Verdicts rest on source-verified caller chains. The horizon is 365 days per `README.md:3-5` and `lat.md/season-workflows.md#Planning`; the published baseline in `docs/reference/scripted-year-baseline.json` is a no-op/scripted reproducibility artifact, not evidence for this lens.


## What is broken or missing for an AI agent

No additional stage-specific defect beyond the boundary and receipt gaps described above; see `findings-and-fixes.md` for severity-ranked items.

## How to fix

Publish a seed-1 compliance-lane counterfactual carrying persisted flags through to cash and NAV, recorded under `lat.md/validity-evidence#Counterfactual lens harness`.

## Evidence

Source-verified by the cited file/symbol pairs and live-caller chains; no runtime dispatcher probe was executed.
