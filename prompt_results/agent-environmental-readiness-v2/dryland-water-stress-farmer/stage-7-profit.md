# Stage 7 — Profit

**Verdict: No rainfed-drought profit proof.** All shipped seeds are unprofitable, and the lens counterfactual prices soil fertility (N/P/K) rather than a water-stress decision.

## Design intent

Root `README.md` says the scripted driver is a regression driver, not an AI evaluation, with profitability flags checked against recomputed NAV; `lat.md/validity#Publication gates` V5 fixes the one-crop-year horizon.

## Traced caller chain

`scoring.ts#scoreFarmRun` → profit/NAV → `docs/reference/scripted-year-baseline.json#attempts`; counterfactual → `runner/lifecycle-drivers-environmental.ts#environmentalLensCounterfactual:120-137`.

## What works (source-verified)

- The committed artifact publishes per-seed NAV/profit/hashes and `scripts/check-reference-year.ts` re-verifies them; `profitable` flags fail closed.
- Mechanical settlement (Stages 2–6) is real, so a genuinely dry year would change bushels and cash if it occurred.

## What is broken / missing for an AI agent

- `[runtime-probed from artifact]` Seed `"1"` profit = **−20,105,289¢**, seed `"2"` = **−26,548,381¢**, seed `"3"` = **−13,077,812¢**; all `profitable:false`. No fixed-seed year rewards moisture-aware rainfed sizing.
- `[source-verified]` The `dryland-water-stress-farmer` counterfactual (`lifecycle-drivers-environmental.ts:748-754`) is `soilLens(..., FERTILE, DEPLETED, ['rainfed','dryland-stressed'])`, whose `soilTransform` (`:257-264`) patches soil N/P/K only. The reported `deltaCents: 142,479`, `pass:true` proves NAV responds to fertility, not to ET deficit or Ky stage.
- No `dryland_year` driver or scenario exists in `runner/lifecycle-drivers.ts`/`scenario-library.ts` (source scan).

## How to fix

Add a `dryland_year` driver with paired rainfed stress/control arms using the real `etDeficitYieldFactor` path, assert a NAV band, and publish a fixed-seed floor. Replace the soil-fertility proxy with a transform that lowers `soil.waterMm`/raises ET demand and actually runs the season. Add the drought event/scenario from Stage 3 so the lens can fire.
