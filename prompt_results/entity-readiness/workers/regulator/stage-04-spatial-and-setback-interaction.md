# Stage 4 — Spatial and setback interaction

## Claim under audit

Do violation hits follow compliance breaches and use state-derived facts rather than caller labels?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `compliance.ts:369,489` | source-verified | violation reputation on filing / application records |
| `compliance-night.ts:119` | source-verified | inspection violation on caught breach |
| `reputation.ts#recordViolationReputation:270-293` | source-verified | −12 severe, −4 otherwise; keyed marks |
| `community.ts#neighbourIsDriftExposed:550-568` | source-verified | generic drift geometry, not regulator-specific |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Effective | compliance breach | obligation/breach check | keyed violation mark | Night sweep | marks persist | notice | score hit | `compliance.ts:369` | source-verified |
| Geometry | neighbour setback | generic drift only | advisory | n/a | — | — | — | `community.ts:554-562` | source-verified |

## Verdict

**Mostly functional.** Violation magnitude and marking are live; suppression seam dead (**R-01**, stage 5). Runtime not re-probed.

## Regression scenarios

Positive: a severe breach posts −12 with a keyed mark. Negative: a caller cannot forge a violation kind to avoid the hit.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `POLLUTION_RIDER_PREMIUM_RATE`, `REPUTATION_TRUSTED_MIN_SCORE`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
