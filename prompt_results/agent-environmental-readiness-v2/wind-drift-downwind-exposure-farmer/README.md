# Wind-drift downwind-exposure farmer - environmental readiness audit (re-audit)

Lens: continuous wind speed x direction x distance - spray deposition and
downwind neighbour exposure beyond binary label gates. Fixed seed, 365 days,
public tools.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. This pass is a static re-audit of the
current `src/` after remediation: no `bun test`, no `bun run check`, no season
run, no provider. Everything here is **source-verified** unless labelled
otherwise; there is no runtime probe.

## Documents

| Stage | Document |
|---|---|
| 1 | [01-orientation.md](01-orientation.md) |
| 2 | [02-setback.md](02-setback.md) |
| 3 | [03-deposition.md](03-deposition.md) |
| 4 | [04-spray-decision.md](04-spray-decision.md) |
| 5 | [05-neighbour-exposure.md](05-neighbour-exposure.md) |
| 6 | [06-consequence.md](06-consequence.md) |
| 7 | [07-profit.md](07-profit.md) |
| - | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

Drift exposure is genuinely continuous in wind, direction and distance, and it
really settles: deposition reduces efficacy, seeds a neighbour complaint roll,
docks standing, and standing prices into NAV and neighbour trades. The
decision layer is not yet trustworthy. The biggest new findings are that
`driftComplaintRisk` and `windTowardSensitiveFromBearing` treat
`windDirectionDeg` as "wind from" while the documented record, deposition,
bees, hail and label checks treat it as "wind toward" (WD-H1); caller
`bufferM` overrides the hard label setback and becomes the settlement exposure
base (WD-H2); and the wind-widened setback zeroes deposition inside it, so the
closest neighbours lose exposure as wind rises (WD-H3).

Counts: **3 High, 9 Medium, 7 Low**. Of the five prior findings, none is fully
resolved: 2 are partially resolved (prior M1, M3) and 3 are still present
(prior M2, L1, L2).

## Re-audit notes

- The previous report is stale in both directions: `get_drift_risk` and the
  per-field `driftGeometry` readout are new and were absent before; but the
  new pre-spray hold also makes the inverted direction convention a hard gate.
- Remediation claims checked in current `src/`:
  - "W-01 resolved: `sprayDriftDecision` wired into field work and
    observation" - **confirmed** (field-work.ts 382-416; observe-views.ts
    3719-3764).
  - "W-05 seeded-wind defaults live" - **not on the drift path**: the only
    seeded wind-direction fallback is `hailSwathForDay` (weather.ts 1599-1601);
    drift readouts fall back to wind 0 / direction 0 without a seed.
  - "W-06 unit conversion via `MPH_PER_MS` live" - **partial**:
    `MPH_PER_MS`/`windMphFromMs` exist and events.ts uses them, but the
    literal `2.2369362920544` is still duplicated at work-order-label-checks.ts
    100, 354 and application-constraints.ts 810 (WD-L4).
  - "Remaining high-priority caveat: label and settlement authorities still
    disagree and the profit lens is a soil proxy" - **still accurate**, now
    split into WD-M1 (0.25 vs 0.35 tolerance, binary vs continuous) and WD-M9
    (thin default consequence; standing is one bucket of
    `environmentalQualityBreakdown`).

## Key sources

`src/farmbench/engine/weather.ts#driftSetbackDistanceM`, `#driftDepositionFactor`,
`#DailyWeather`, `#weatherForStateRead`;
`src/farmbench/engine/application-constraints.ts#DRIFT_MIN_WIND_MPH`,
`#driftOffTarget`, `#complaintLikely`, `#sprayDriftDecision`,
`#DRIFT_RISK_TOLERANCE`, `#MPH_PER_MS`, `#windMphFromMs`,
`#windTowardSensitiveFromBearing`;
`src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints`,
`#sprayComplaintMagnitude`, `#sprayPassGeometry`;
`src/farmbench/engine/community.ts#driftComplaintRisk`,
`#sprayDriftDecision`, `#SPRAY_DRIFT_RISK_TOLERANCE`, `#recordDriftComplaint`,
`#recordDriftComplaintAtMagnitude`, `#nearestSensitiveNeighbour`;
`src/farmbench/tools/registry/field-work.ts#spray_field`;
`src/farmbench/tools/registry/community.ts#get_drift_risk`;
`src/farmbench/tools/registry/observability.ts#get_spray_stop_status`;
`src/farmbench/tools/work-order-label-checks.ts#checkStandardSprayBlocks`;
`src/farmbench/tools/work-order-planning.ts#sprayLegalContextWithBuffer`;
`lat.md/weather.md#Field weather`, `lat.md/community-welfare.md#Community standing`,
`lat.md/compliance-trade.md#Application label checks`.
