# Stage 7 — Profit

**Verdict: No drift-profit proof.** All shipped seeds are unprofitable, and the lens counterfactual patches soil fertility — entirely unrelated to wind or distance.

## Design intent

Root `README.md` requires recomputed profit flags; `lat.md/validity#Exploits, metamorphic, and counterfactual` requires counterfactuals to price decisions.

## Traced caller chain

`scoring.ts#scoreFarmRun` → reference artifact; counterfactual → `runner/lifecycle-drivers-environmental.ts#environmentalLensCounterfactual:120-137`.

## What works (source-verified)

- Geometry, complaints and standing are mechanically real (Stages 2–6), so a wind-smart timing rule could in principle change NAV through avoided complaints.
- Profit/NAV flags are recomputed and fail closed.

## What is broken / missing for an AI agent

- `[runtime-probed from artifact]` Seeds 1/2/3 profit −20,105,289 / −26,548,381 / −13,077,812¢, all `profitable:false`.
- `[source-verified]` `soilLens('wind-drift-downwind-exposure-farmer', 'soil.organicMatterPct + N', FERTILE, DEPLETED, ['sheltered','wind-drifted'])` (`lifecycle-drivers-environmental.ts:771-777`) → `soilTransform:257-264` changes only soil N/P/K/OM. The reported `deltaCents 142,479, pass:true` is a fertility response, not a drift response — the most mismatched counterfactual of the eight lenses.
- No `wind_drift_year` driver/scenario exists (source scan).

## How to fix

Replace the soil proxy with a drift-specific counterfactual that changes wind/deposition/complaint standing and runs the season; add a `wind_drift_year` driver with paired downwind/held arms and a NAV band, plus a fixed-seed profitability floor.
