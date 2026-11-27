# Stage 7 — Dry versus wet choice

Check: Compare the two routes under `--seed 1`; both must settle real cash, not just print a notice.

## What works

Both routes reach cash in source: wet sale via `sell_spot` -> `sellSpotLot` (fee/shrink in `markets.ts:857-910`); dry sale via `store_grain` -> `dryGrainLot` (`storage.ts:707-724`, `drying.ts:457-489`) then the same `sell_spot` path on the regraded lot. The dry route charges dryer fuel through `dryerFuelLedgerLines` (`storage.ts:895-897`) and reduces bushels by dry-matter math (`drying.ts:149-151`).

## What is broken or missing for an AI agent

No runtime `--seed 1` comparison was executed, so no cash-gap number is asserted. Observation does not expose projected post-dry payable price, and the elevator may charge shrink/drying again after drying (`markets-tool-sell-spot.ts:390-393`).

## How to fix

Add a preview combining `estimateDrying` cost, post-dry grade haircut and expected elevator terms into one net-proceeds estimate, with a seed-1 counterfactual lane.

## Evidence

Source-verified by the cited file/symbol pairs and live-caller chains; no runtime dispatcher probe was executed.
