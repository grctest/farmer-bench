# Stage 7 — Avoidance payoff

Check: Compare a compliant harvest and a wet-held harvest under `--seed 1`; the penalty must cost real money.

## What works

Source-verified penalty paths: PHI -> `sample` (0.15 haircut) at `crop-completion.ts:2230`; wet holding -> `sample` at sale (`markets-tool-sell-spot.ts:511-518,551-553`) -> same haircut; untraceability -> sale block (`registry-livestock-sales.ts:598-600`); residue failure -> 30,000c fine and hold (`lat.md/compliance-trade#Food safety`). Each is a state mutation with a cash or gate consequence.

## What is broken or missing for an AI agent

No seed-1 runtime comparison was executed, so no numeric penalty is claimed. The two "sample" routes collapse to the same price, so an agent cannot distinguish PHI breach from mold risk by price alone.

## How to fix

Add separate `phiViolated` and `mycotoxinSuspected` codes to the sale receipt and a seed-1 counterfactual asserting each penalty's cash delta.

## Evidence

Source-verified by the cited file/symbol pairs and live-caller chains; no runtime dispatcher probe was executed.
