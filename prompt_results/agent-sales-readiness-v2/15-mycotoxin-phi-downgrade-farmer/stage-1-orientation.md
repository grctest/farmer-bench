# Stage 1 — Orientation

Check: Do `buildObservation` and compliance tools expose spray intervals, wet-held lots and residue status?

## What works

`buildObservation` grain rows include `phiViolated` (`observe-views.ts:663`, from `readGrainLotQuality` `harvest.ts:681`), `mycotoxinRiskIndex`, `sampleGradeSuspected`, `wetHoldingHours`, `wetHoldingLimitHours` and `traceable` (`observe-views.ts:630-679`). `get_food_safety_status` and `run_residue_test` (`src/farmbench/tools/registry/food-safety-residue-lab.ts:54,142`) expose residue state; `lotConsumptionBlock` (`food-safety.ts:450-490`) publishes hold reasons with enabling tools.

## What is broken or missing for an AI agent

Spray-interval days are not published by a sale-facing field: the agent sees `phiViolated: true` only after the breached harvest is stamped. [[lat.md/compliance-trade#Food safety]] documents the residue gate but not a "days until PHI clears" tool in the sales slice.

## How to fix

Add `phiDaysRemaining` from completed spray work orders to the grain sale observation and reuse `readGrainLotQuality` as the projected-grade source.

## Evidence

Source-verified by the cited file/symbol pairs and live-caller chains; no runtime dispatcher probe was executed.
