# Stage 6 — Observation and alerts

## Claim under audit

Do status tools disclose creek standing band, distance/bearing and next enabling tool?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `community.ts#communityReport:382-428` | source-verified | standing, band, distanceKm, bearing, waterBody, complaints |
| `observe-views.ts:754-763` | source-verified | counterparty band + priceMultiplier + enablingTool |
| `community.ts:362` | source-verified | NAV description wrong (NB-03) |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Observable | `get_community` / observation | always on | read-only | n/a | — | band + 0.4 km south + waterBody | — | `communityReport:382-428` | source-verified |
| Gap | priced/donated split | absent | — | n/a | — | not disclosed | NAV inconsistent | `community.ts:362` | source-verified (gap) |

## Verdict

**Mostly functional.** Standing and geometry observable; split not disclosed (**NB-03**). Runtime not re-probed.

## Regression scenarios

Positive: observation shows creek band and water-body flag. Negative: a hidden standing change must surface next observation.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `NB-03`. No runtime provider or full suite was run.
