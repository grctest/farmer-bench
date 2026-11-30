# Stage 7 — Profit

## What the agent needs

A fixed-seed 365-day year must reward wind-smart timing and punish drift damage to standing.

## What works

- A paired counterfactual is published: `wind-drift-downwind-exposure-farmer` seed 3, metric `nav`, delta **142479**, `pass:true` (`docs/reference/scripted-year-baseline.json`). [committed-artifact]

## What is broken or missing

- **W-02 (High):** the delta is a fertility proxy — `soilLens('wind-drift-downwind-exposure-farmer','soil.organicMatterPct + N',FERTILE,DEPLETED,['sheltered','wind-drifted'])` (`lifecycle-drivers-environmental.ts:774-780`), identical to the nutrient/dryland soil lenses. Seeds 1/2/3 all `profitable:false`. [committed-artifact][source-verified]

## How to fix

Drift-specific counterfactual (hold/proceed on a windy day) with an NAV band and a profitable seed.

## Previously reported — now resolved / partial

`get_drift_risk` now defaults wind direction/speed from seeded `dailyWeather` rather than a hardcoded 225° (`community.ts:1638-1645`) [S]; caller wind overrides now explicitly labeled advisory (`:1633-1634`) — partial W-05 fix [S]; `driftDepositionFactor`/`driftSetbackDistanceM` continuous and consumed by settlement (`crop-interventions.ts:265-321`) [S][R]; `driftComplaintRisk` continuous and complaints mutate standing (`community.ts:571-609`, `crop-interventions.ts:327`) [S][R].

## Renewal (current source)

Stage remains only partially functional: `lifecycle-drivers-environmental.ts:774-780` still uses `soilLens('soil.organicMatterPct + N', FERTILE, DEPLETED, ...)`, a fertility proxy shared with other soil lenses (F2), and no profitable reference seed is published.
