# Stage 5 — Fatigue, recovery and overtime

## Claim under audit

Does `fatigueGainForHours` charge fatigue per cut, `NIGHT_FATIGUE_RECOVERY_POINTS` recover it at Night, overtime use the published multiplier, and does fatigue change cut quality or safety through `safetyIncidentRate` rather than only being displayed?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `labor.ts#fatigueGainForHours:104` | source-verified | live fatigue accrual from hours |
| `labor.ts#NIGHT_FATIGUE_RECOVERY_POINTS:141` | source-verified | 12 points Night recovery |
| `labor-system.ts:868,1024` | source-verified | recovery applied on Night passes |
| `labor.ts#OWNER_OPERATOR_BANDS:289` | source-verified | overtime multiplier authority |
| `labor-system.ts:894-898` | source-verified | `updateWorkerDay` uses overtime multiplier when hours > shiftHours |
| `safety-system.ts#safetyIncidentRate:7` | source-verified | live incident-rate consumer in `labor-system.ts:218-220,335-360` |
| `crop-completion.ts:1363` | source-verified | fatigue/skill changes bunch value via `workerSkillFactor` |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Effective | generic work order / duty hours | scheduler tools | fatigue accrues in `dailyLaborCycle` | Night recovery | `worker.fatigue`, `hoursWorked`, `payAccruedCents` | crew readiness | overtime pay posted | `labor.ts:104,141,289`, `labor-system.ts:868,894-898` | source-verified |

Fatigue/recovery/overtime are genuinely live and durable across ticks, and fatigue affects value and safety. Because no cut-specific hours are booked (F-01), a repeated cut across four bloom windows cannot accumulate cut-attributable fatigue. No new finding beyond F-01/F-06.

## Verdict

**Partially functional (source)** — mechanics live, cut attribution absent. Runtime not re-probed.

## Regression scenarios

Positive: a fatigued worker's cut lowers value and raises incident risk. Negative: fatigue never changes a cut; test must fail after F-01 fix.

## Audit frame

Seed `farmbench-audit-052`, ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
