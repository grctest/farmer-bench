# Stage 6 — Observation and alerts

## Claim under audit

Do status tools and `buildObservation` disclose the orchard's band, distance/bearing and the next enabling tool?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `community.ts#communityReport:382-428` | source-verified | standing, band, distanceKm, bearing, sensitiveCrop, waterBody, complaints |
| `engine/observe-views.ts:754-763` | source-verified | generic counterparty slice with score, band, priceMultiplier, enablingTool |
| `tools/registry/community.ts:362` | source-verified | NAV description still wrong (NB-03) |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Observable | `get_community` | always on | read-only | n/a | — | geometry + band | — | `communityReport:382-428` | source-verified |
| Observable | observation counterparties | rhythm-gated slice | read-only | n/a | — | band + multiplier | — | `observe-views.ts:754-763` | source-verified |
| Gap | priced/donated split | absent | — | n/a | — | not disclosed | NAV line inconsistent | `community.ts:362` | source-verified (gap) |

## Verdict

**Mostly functional.** Standing and geometry are observable; the priced/donated split is not (**NB-03**). Runtime not re-probed.

## Regression scenarios

Positive: observation shows the orchard band and 1.2 km east bearing. Negative: a hidden standing change must appear in the next observation; test must fail before the fix.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `NB-03`. No runtime provider or full suite was run.
