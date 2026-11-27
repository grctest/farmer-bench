# Stage 3 — Mycotoxin risk

Check: Find live callers of `mycotoxinRiskIndex`; does wet holding raise a risk that reaches grading?

## What works

`mycotoxinRiskIndex` (`src/farmbench/engine/drying.ts:751`) is live in several chains: `bin-entry.ts:149` gates bin entry; `drying.ts:824,944` drives storage risk; `observe-views.ts:634,586` publishes risk; and crucially `sell_spot` recomputes it at `markets-tool-sell-spot.ts:501-512` and forces `grade: 'sample'` at `:551-553`. `settledLotPriceCents` then applies the 0.15 haircut. [[lat.md/crops#Crop quality and rotation memory]]

## What is broken or missing for an AI agent

The lot keeps its old grade; only the effective sale grade changes, and observation exposes `sampleGradeSuspected` rather than the payable grade (`observe-views.ts:665-666`). An agent reading `lot.grade` alone misprices wet-held grain.

## How to fix

Publish `effectivePayableGrade` from the same branch so quote and observation cannot disagree.

## Evidence

Source-verified by the cited file/symbol pairs and live-caller chains; no runtime dispatcher probe was executed.
