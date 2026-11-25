# Audit: The wind-drift / downwind-exposure farmer (v2, original re-analysis)

## Verdict

**Partially ready.** Core gap: drift is settled continuously (setback, deposition, complaints → standing → NAV) but the spray decision stage offers no hard wind/distance hold-or-proceed gate, and wind direction is not exposed on the observation surface (`get_drift_risk` defaults to a literal 225°), so an agent cannot act on the continuous risk it is supposed to manage.

- **Lens:** continuous wind speed × direction × distance — spray deposition and downwind neighbour exposure beyond binary label gates.
- **Method:** read the prompt + root `README.md` + all non-test `lat.md/*.md` docs, then re-derived findings from current `src/**`. Seed-1 pure-function probes via `node` confirmed wind `2.0–11.9 m/s`, 221 bearings, 182 smoke-restricted days and 24 lightning days; `driftComplaintRisk` responds to wind/direction. Full dispatcher probes blocked by injected `EIO` on `bun`; no live model provider used.
- **Scope:** drift decisions only; no fertility, sprayer hygiene, pesticide identity, or marketing; home life and succession out of scope.

## Stage documents

| Stage | Doc | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partial |
| 2. Setback | [stage-2-setback.md](stage-2-setback.md) | Partial |
| 3. Deposition | [stage-3-deposition.md](stage-3-deposition.md) | Partial |
| 4. Spray decision | [stage-4-spray-decision.md](stage-4-spray-decision.md) | **Broken** |
| 5. Neighbour exposure | [stage-5-neighbour-exposure.md](stage-5-neighbour-exposure.md) | Works |
| 6. Consequence | [stage-6-consequence.md](stage-6-consequence.md) | Partial |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) | Partial |

## Key docs and symbols

- `lat.md/weather#Field weather`, `lat.md/compliance-trade#Application label checks`, `lat.md/community-welfare#Community standing`, `lat.md/tool-domains#Work-order tools`, `lat.md/tool-domains#Schema fallbacks`.
- `src/farmbench/engine/weather.ts#driftSetbackDistanceM` (:1252), `#driftDepositionFactor` (:1219).
- `src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints` (:216-305); `src/farmbench/engine/crop-operations.ts:575-613` (on-target deposition); `src/farmbench/engine/community.ts#driftComplaintRisk` (:291).
- `src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks` (:100-213); `src/farmbench/tools/registry/community.ts#get_drift_risk` (:739-768); `src/farmbench/tools/registry/observability.ts#get_spray_stop_status` (:1327).
- `src/farmbench/engine/scoring.ts:221-224,330-359` (standing → NAV).

## What works

`driftSetbackDistanceM` is live in complaint/efficacy settlement, `driftDepositionFactor` is continuous in wind/bearing/distance and drives both retained deposit and neighbour complaints, gusty seed-1 days exist, complaints really dock neighbour standing and write notices, and standing now carries an audited NAV adjustment (400 cents/point). Tool schemas expose wind/setback/deposition/drift-override keys.

## What is broken

No hard drift hold/proceed rejection (the label engine records drift as a warning), wind direction is unobservable and `get_drift_risk` substitutes a constant 225°, the on-target deposition uses a synthetic always-downwind proxy and neighbour bearings are cardinal-only, three competing "risk" helpers are mostly dead, and there is no drift-response counterfactual.

Full ranked evidence and fixes: [findings-and-fixes.md](findings-and-fixes.md).
