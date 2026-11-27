# Stage 8 — Settlement and evidence

Check: Does a fixed-seed 365-day year show the value landing in cash, receivables, NAV or buyer standing?

## What works

Quality-to-cash chain: N program (`crop-nutrients.ts:127-145`) -> protein on lot (`crop-completion.ts:1806,2272`) -> malting factor and grade (`:1822-1823,2164,2233`) -> `settledLotPriceCents` (`market-sale-paths.ts:205-290`) -> `spotQuoteForLot` (`markets.ts:763`) -> `sellSpotLot` cash/ledger (`:857-910`) -> `recordBuyerSale` (`markets-tool-sell-spot.ts:636-640`). [[lat.md/scoring#NAV and outcomes]]

## Runtime boundary
No `--seed 1` dispatcher run was executed, so no observed cash/receivables figure is claimed. Verdicts rest on source-verified caller chains. The horizon is 365 days per `README.md:3-5` and `lat.md/season-workflows.md#Planning`; the published baseline in `docs/reference/scripted-year-baseline.json` is a no-op/scripted reproducibility artifact, not evidence for this lens.


## What is broken or missing for an AI agent

No additional stage-specific defect beyond the boundary and receipt gaps described above; see `findings-and-fixes.md` for severity-ranked items.

## How to fix

Add a counterfactual lane varying nitrogen timing and recording protein, grade, `valueCentsPerUnit` and cash in one receipt.

## Evidence

Source-verified by the cited file/symbol pairs and live-caller chains; no runtime dispatcher probe was executed.
