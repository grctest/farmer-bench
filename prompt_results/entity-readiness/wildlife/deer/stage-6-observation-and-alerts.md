# Stage 6 - Observation and alerts

Verdict: **Partially functional** (source-verified; DR-01 High, DR-05 Low). Runtime not re-probed.

## Evidence matrix

| Gate | Requirement | Source reality | Evidence |
|---|---|---|---|
| Scouting tool | Charges and appends a bounded noisy observation | `scout_wildlife` charges `scoutingCostCents(acres)` and calls `recordWildlifeObservation` | `src/farmbench/tools/registry/wildlife.ts` (31-112) |
| All-zero contract | All-zero draw on an unseamed field returns unchanged state | `recordWildlifeObservation` returns `{ ok: true, state }` without creating the seam | `src/farmbench/engine/wildlife.ts#recordWildlifeObservation` (806-812) |
| Result honesty | `seamActive`/`damageModelActivated` must describe the returned state | Handler hardcodes `seamActive: true` and `damageModelActivated: !seamWasActive` **before** checking what was recorded | `registry/wildlife.ts` (96-110) |
| Observation bound | 12 per field, 30-day staleness | Filter and cap | `wildlife.ts` (142-148, 800-806) |
| Noise | Never publishes hidden truth | Bounded +/- noise around the seeded draw; all-zero stays zero | `wildlife.ts#wildlifeObservation` (234-272) |
| Status tool | Species, pressure, age, stale flag, confidence, controls, damage factor, recommendations | `get_wildlife_status` | `registry/wildlife.ts` (164-260); `wildlife.ts#observedWildlifePressureStatus` (594-632) |
| Alerts | Actionable with enabling tool | `wildlifeAlerts` at fresh pressure >= 0.3, plus a crop-damage complaint at >= 0.55 | `wildlife.ts#wildlifeAlerts` (835-885) |
| Observation tail | Published in `buildObservation` | Wildlife pressure projection with age/stale flag and control catalogue | `src/farmbench/engine/observe-alerts.ts`; `src/farmbench/engine/observe.ts#buildObservation` |

## Trace

`scout_wildlife` -> `wildlifeObservation` -> `recordWildlifeObservation` -> ledger -> result. `get_wildlife_status` reads the latest fresh observation and the damage factor. `wildlifeAlerts` and the observation tail repeat the pressure with an enabling tool.

The all-zero path is where the surface lies: on a fallow field or a fully out-of-season draw, `recordWildlifeObservation` deliberately records nothing, yet the handler has already charged cash and returns `seamActive: true` with `damageModelActivated: true`. The state has no seam, so `get_wildlife_status` would report `seamActive: false` immediately after.

## Findings

### DR-01 - Scouting charges and reports activation without recording (High)

- Severity: High (advertised capability dead, materially misleading, money leaves the account for no state change). Evidence class: source-verified.
- Where: `src/farmbench/tools/registry/wildlife.ts#scout_wildlife` (96-110); `src/farmbench/engine/wildlife.ts#recordWildlifeObservation` (806-812).
- Why: `recordWildlifeObservation` intentionally no-ops for an all-zero draw on an unseamed field, but the handler does not check whether the state changed; it posts the scouting ledger entry and returns `seamActive: true`, `damageModelActivated: true`. An agent pays for a scouting visit that produced no observation and believes the damage model is active when it is not.
- Fix: compare `recorded.state` with `state` (or return a `recorded` flag from the engine) and, when nothing was recorded, skip the ledger posting and return a notice (`NO_WILDLIFE_DETECTED`, `seamActive: false`); derive both flags from the returned state.
- Positive regression: scout a fallow field -> no charge, `NO_WILDLIFE_DETECTED`, `seamActive: false`.
- Negative regression: scout a host crop with a non-zero draw -> one observation appended, seam created, fee charged once.

### DR-05 - No alert for expiring controls or stale observations (Low)

- Severity: Low. Evidence class: source-verified.
- Where: `src/farmbench/engine/wildlife.ts#wildlifeAlerts` (835-885); `#controlEfficacy` (274-296).
- Why: alerts fire only from a fresh observation at >= 0.3; a control that is about to expire or an observation that just went stale produces nothing, so protection can lapse silently.
- Fix: emit a low alert when the best active efficacy on a seamed field drops below a band or the last observation is stale, naming `install_wildlife_control`/`scout_wildlife`.
- Positive regression: a fence on day 360 -> expiring alert.
- Negative regression: no seam -> no alerts.

## Regression scenarios

- Positive: fresh observation at 0.4 -> one medium alert naming `install_wildlife_control` (no active controls).
- Negative: stale observation -> pressure null, stale true, no alert.
