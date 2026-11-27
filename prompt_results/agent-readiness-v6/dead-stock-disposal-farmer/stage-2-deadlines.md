# Stage 2 — Deadlines (partially functional)

Severity-scaled 24–72 h deadlines and a flat late fine are live in `standard`; the realism-only compounding path layers a geometric charge on the same stale-death detection. No countdown alert projects the deadline to the agent.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `disposalClock`, `deadStockDeadlineHours`, `deadStockCompliance` |
| Reachable | Pass | source-verified | both use persisted ordinals, no caller clock |
| Executed | Pass | source-verified | `animal-care.ts:584-615` calls `disposalClock` on a `dispose` task |
| Effective | Pass | source-verified | `LATE_DISPOSAL_FINE_CENTS = 15_000` (`livestock-husbandry.ts:1327`) posted via the care handler |
| Observable | Fail | source-verified | no deadline/remaining-hours field in observation found |
| Settled | Pass | source-verified | fine posts through handler ledger path |
| Repeatable | Pass | source-verified | pure ordinal arithmetic; cross-year via `yearIndex*365+day` |

## Trace

`deadStockDeadlineHours(severity)` = `MIN + (MAX-MIN)*severity` over [0,1] giving 24–72 h (`waste-system.ts:239-249`). `disposalClock` uses `conditionSeverity` or derives from `healthPct`/`diseaseSeverity`; `deadStockCompliance(severity, hoursElapsed)` returns `hoursElapsed <= deadline`. `staleDisposalClock` (`livestock-husbandry.ts:1425`) applies the same compliance test with `deadStockConditionSeverity({healthPct, diseaseSeverity})`, returning `daysLate = max(1, floor(daysSinceDeath - deadlineDays))`.

The prompt's "routine disposal vs realism-gated compounding" distinction is **source-verified**: `advanceDisposalCompounding` no-ops unless `rulesetId === 'realism_v1'` or `enableDisposalCompounding === true`.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| 24–72 h severity deadline | source-verified | `waste-system.ts#deadStockDeadlineHours` :239 |
| Flat 15k late fine | source-verified | `livestock-husbandry.ts:1327,1383` |
| Standard vs realism split | source-verified | `livestock-husbandry.ts#advanceDisposalCompounding` :1490-1500 |
| Deadline not observed | source-verified | no alert projection found |

Finding: DS-02, DS-03. No runtime probe.
