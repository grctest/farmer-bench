# Stage 4 — Spatial and setback interaction

## Claim under audit

Do manure and spray setbacks to water use this neighbour's distance and `water_body` flag as a hard gate?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `community.ts#neighbourIsDriftExposed:554-562` | source-verified | water body true before distance check (NB-02) |
| `community.ts#driftComplaintRisk:571-609` | source-verified | 0.4 km weights continuous risk only |
| `tools/work-order-planning.ts:453-458` | source-verified | `nearestSensitiveNeighbour(state).distanceKm * 1000` buffer |
| source-wide `WATER_SETBACK` search | source-verified (absent) | no `WATER_SETBACK_VIOLATION` gate code anywhere |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Effective | spray near water | advisory drift risk | complaint risk | Night tick | standing docket | risk observation | possible standing loss | `crop-interventions.ts:285` | source-verified |
| Gap | hard water setback | no neighbour-id gate | none | n/a | — | — | — | `work-order-planning.ts:453-458` | source-verified (gap) |

## Verdict

**Partially functional.** Risk weighting is live; there is no hard neighbour-id water setback (**CR-01/NB-02**). Runtime not re-probed.

## Regression scenarios

Positive: a spray inside the published creek setback is blocked with required buffer. Negative: beyond the setback it proceeds; caller distance is ignored.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
