# Stage 4 — Clamp

**Verdict: Functional — cool/humid recorded conditions reduce the decay multiplier.**

## Design intent

`lat.md/crops.md#Crop quality and rotation memory` describes clamps; `lat.md/weather.md#Daily weather` supplies holding temperature context.

## What works

- [source-verified] `hold_produce` validates temperature `[-30, 50]` and RH `[0, 100]` and persists them (`storage.ts:2206-2241`); `harvestQualityOverlay` seeds them at catalog safe-range midpoints (`crop-quality.ts:955-958`).
- [source-verified] `produceHoldingLoss` penalises temperature below/above the safe band and RH below/above the safe band with bounded chill/heat/dry/wet terms (`:704-722`).
- [runtime-probed] Same 240 h hold: warm/dry loss 0.657 vs cool/humid 0.307 — the clamp conditions materially change the outcome.

## What is broken or missing for the agent

- [source-verified] The clamp readings are agent-supplied (validated, not sensor-derived); there is no seeded holding-temperature drift from weather after the lot is stored, so a cool clamp stays cool for the whole hold (R-05, low).
- [source-verified] `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER` remains root-only (R-03).

## How to fix

- Optionally advance `holdingTempC` toward seeded ambient/structure temperature per Night so an unmanaged clamp warms (R-05).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER (:255) is live; scoping and static temperature (Low) remain open.
