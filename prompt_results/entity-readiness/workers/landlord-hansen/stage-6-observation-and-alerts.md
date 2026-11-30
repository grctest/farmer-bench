# Stage 6 — Observation and alerts

## Claim under audit

Do status tools disclose the named lessor's standing band, lease link and next enabling tool?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `community.ts#communityReport:382-428` | source-verified | neighbour standing/band (not landlord reputation) |
| `observe-views.ts:754-763` | source-verified | generic counterparty slice with score/band/enablingTool |
| `advanced-systems.ts:383-385` | source-verified | negotiation reports `standingSource:'landlord_reputation'` but generic score (LH-01) |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Observable | observation/lease tools | available | read-only | n/a | — | band + standingSource | — | `observe-views.ts:754-763` | source-verified |
| Gap | resolved key disclosure | absent | — | n/a | — | generic score shown | — | `advanced-systems.ts:386-388` | source-verified (gap) |

## Verdict

**Mostly functional.** Band and source label are observable; the resolved named key is not disclosed (**LH-01/NB-03**). Runtime not re-probed.

## Regression scenarios

Positive: a negotiation surfaces the named lessor's resolved key and score. Negative: a hidden standing change must surface next observation.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `LH-01`, `NB-03`. No runtime provider or full suite was run.
