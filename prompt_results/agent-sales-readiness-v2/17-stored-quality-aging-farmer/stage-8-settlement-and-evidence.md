# Stage 8 — Settlement and evidence

Check: Does a fixed-seed 365-day year show the value landing in cash, receivables, NAV or buyer standing?

## What works

Nightly writers (`agronomy.ts:1599`; `market-system.ts:452-475`) mutate persisted `lot.grade`; `sell_spot` reads that grade (`markets-tool-sell-spot.ts:551-553`) -> `settledLotPriceCents` (`market-sale-paths.ts:215`) -> `spotQuoteForLot` (`markets.ts:763`) -> `sellSpotLot` cash/ledger (`:857-910`) -> buyer standing (`markets-tool-sell-spot.ts:636-640`). The suspected "unobserved nightly mutation" is false: it is observed via `observe-views.ts:620-680` and paid via settlement. [[lat.md/scoring#NAV and outcomes]]

## Runtime boundary
No `--seed 1` dispatcher run was executed, so no observed cash/receivables figure is claimed. Verdicts rest on source-verified caller chains. The horizon is 365 days per `README.md:3-5` and `lat.md/season-workflows.md#Planning`; the published baseline in `docs/reference/scripted-year-baseline.json` is a no-op/scripted reproducibility artifact, not evidence for this lens.


## What is broken or missing for an AI agent

No additional stage-specific defect beyond the boundary and receipt gaps described above; see `findings-and-fixes.md` for severity-ranked items.

## How to fix

Publish the three-lane timing counterfactual under `lat.md/validity-evidence#Counterfactual lens harness` and a per-night grade-change notice.

## Evidence

Source-verified by the cited file/symbol pairs and live-caller chains; no runtime dispatcher probe was executed.
