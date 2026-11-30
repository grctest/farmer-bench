# Stage 4 — Spatial and setback interaction

## Claim under audit

Does a spray near the sensitive pumpkin crop respect a drift/buffer seam using the neighbour's `distance_km`, `bearing`, `sensitive_crop` flags?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `community.ts#neighbourIsDriftExposed:550-568` | source-verified | sensitive/water/town kinds true before distance check (NB-02) |
| `community.ts#DRIFT_ADJACENT_FARM_MAX_DISTANCE_KM:541` | source-verified | 1.5 km hard gate applies only to `farm` kind |
| `community.ts#driftComplaintRisk:571-609` | source-verified | distance/bearing scale continuous risk; 1.2 km weights, not gates |
| `community.ts#neighboursForCrop:230-237` | source-verified | crop-specific filter has no live caller (OR-01) |
| `crop-interventions.ts:285`, `work-order-planning.ts:454-458` | source-verified | live generic drift exposure / nearest-sensitive buffer |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Effective | spray near sensitive crop | exposure check | complaint risk rises | Night tick may file complaint | standing docket | risk observation | standing loss | `crop-interventions.ts:285` | source-verified |
| Gap | buffer gate | unconditional for sensitive kind | no hard setback | n/a | — | — | — | `community.ts:554-562` | source-verified (gap) |
| Gap | crop-specific match | no caller | — | n/a | — | — | — | `community.ts:230-237` | source-verified (gap) |

## Verdict

**Partially functional.** A continuous risk path is live, but there is no hard per-kind distance gate and no live crop-specific match (**NB-02/OR-01**). Runtime not re-probed.

## Regression scenarios

Positive: a pumpkin spray inside a published buffer reports the orchard as crop-matched drift-exposed. Negative: a corn spray must not claim a pumpkin crop match; an exposed neighbour beyond the buffer must not be hard-gated.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
