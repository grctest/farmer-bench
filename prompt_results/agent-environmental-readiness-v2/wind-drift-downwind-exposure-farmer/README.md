# Wind-drift downwind-exposure farmer - environmental readiness audit

Lens: continuous wind speed x direction x distance - spray deposition and
downwind neighbour exposure beyond binary label gates. Fixed seed, 365 days,
public tools.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. No full-season run or provider was executed.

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

Deposition is genuinely continuous in wind, direction and distance, and it is
what the complaint settlement uses; the label gate is binary and uses a
different curve. Setback is wind-scaled but direction-blind. No High; three
Medium, two Low.

## Key sources

`src/farmbench/engine/weather.ts#driftSetbackDistanceM`, `#driftDepositionFactor`;
`src/farmbench/engine/application-constraints.ts#DRIFT_MIN_WIND_MPH`,
`#driftOffTarget`, `#complaintLikely`, `#sprayDriftDecision`,
`#DRIFT_RISK_TOLERANCE`, `#MPH_PER_MS`, `#windMphFromMs`;
`src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints`,
`#sprayComplaintMagnitude`; `src/farmbench/engine/community.ts#driftComplaintRisk`,
`#recordDriftComplaint`, `#recordDriftComplaintAtMagnitude`;
`lat.md/weather.md#Field weather`, `lat.md/community-welfare.md#Community standing`.
