# Stage 8 — Settlement and evidence

Check: Does a fixed-seed 365-day year show the value landing in cash, receivables, NAV or buyer standing?

## What works

Source-verified money flow: buyer terms -> `elevatorScaleShrink`/`elevatorDryingFeeCents` (`elevator.ts:185-264`) -> `sell_spot` (`markets-tool-sell-spot.ts:448-478,613-635`) -> `sellSpotLot` paid quantity, fee deduction and ledger posting (`markets.ts:857-910`) -> `finance.cashCents` (`:912-917`) -> `recordBuyerSale` standing (`markets-tool-sell-spot.ts:636-640`). Grade haircut rides the same price via `settledLotPriceCents` (`:522-557`). [[lat.md/enterprise-economics#Chains and sale paths]]

## Runtime boundary
No `--seed 1` dispatcher run was executed, so no observed cash/receivables figure is claimed. Verdicts rest on source-verified caller chains. The horizon is 365 days per `README.md:3-5` and `lat.md/season-workflows.md#Planning`; the published baseline in `docs/reference/scripted-year-baseline.json` is a no-op/scripted reproducibility artifact, not evidence for this lens.


## What is broken or missing for an AI agent

No additional stage-specific defect beyond the boundary and receipt gaps described above; see `findings-and-fixes.md` for severity-ranked items.

## How to fix

Add a seed-1 counterfactual selling one wet lot and one dried lot of identical origin, asserting the cash delta equals fee + shrink + grade-haircut differences within rounding, under `lat.md/validity-evidence#Counterfactual lens harness`.

## Evidence

Source-verified by the cited file/symbol pairs and live-caller chains; no runtime dispatcher probe was executed.
