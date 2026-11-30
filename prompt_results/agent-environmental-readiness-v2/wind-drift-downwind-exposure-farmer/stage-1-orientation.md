# Stage 1 — Orientation (wind and neighbours)

## What the agent needs

`get_field_status`, `get_climate` and `get_drift_risk` must show continuous wind speed/direction and neighbour locations before spraying.

## What works

- `dailyWeather` publishes continuous `windMs`/`windDirectionDeg`; `get_drift_risk` (`tools/registry/community.ts:1626-1665`) now defaults wind from seeded weather and publishes `windMs`, `windDirectionDeg`, `driftComplaintRisk` and `neighbours`. [source-verified]
- The tool description now explicitly labels caller wind overrides "advisory only" (`:1633-1634`) — a partial fix of the stale unlabeled-override gap. [source-verified]
- Docs: `lat.md/weather.md#Weather and climate#Field weather`, `lat.md/community-welfare.md#Community and welfare#Community standing`, `lat.md/compliance-trade.md#Compliance and trade integrity#Application label checks`. [source-verified]

## What is broken or missing

- **W-05 (Medium, partial):** `get_drift_risk` still omits the computed `driftSetbackDistanceM` and `driftDepositionFactor`; the richer geometry is hidden from the agent. [runtime-probed] Seed-1 wind reaches ~11.9 m/s; risk is continuous (below). [source-verified]

## How to fix

Publish computed setback/deposition and downwind exposure in the tool result, and keep the advisory label on overrides.

## Renewal (current source)

Stage is functional: `get_drift_risk` (`community.ts:1626-1665`) publishes seeded wind, complaint risk and neighbours, with overrides labeled advisory. Former W-05 seeded-wind and labeling gaps are resolved; `sprayDriftDecision` is observed in `observe-views.ts:1833`.
