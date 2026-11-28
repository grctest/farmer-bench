# Stage 1: Orientation — body-condition and reserve farmer

## Stage verdict

Partially functional (source-verified), with Medium BC-02 for standard-detail tier visibility.

## Scope

`get_herd_status`, `get_observation`, `track_condition mode=start|stop`: condition, history, trend, reserve days, quality, freeze state and next actions.

## Evidence matrix

| Gate | Current source | Evidence |
|---|---|---|
| Exposed | Single herd-status/track-condition registrations | source-verified |
| Reachable | Herd prerequisite; active livestock domains | source-verified |
| Executed | `herdStatus` builds condition/reserve/alerts | source-verified |
| Effective | `conditionScore`, `bcsTrend`, `reserves`, freeze fraction published | source-verified |
| Observable | Alerts carry enabling tools (`manage_livestock`, `give_colostrum`) | source-verified |
| Settled | Read-only | source-verified |
| Repeatable | Stable | source-verified |

## Positive path

An agent sees condition score, trend, reserve cover, freeze state and the next enabling tool.

## Negative / guard path

**BC-02:** the standard-detail read has no worst hunger/thirst tier or affected-head count; those appear only in realism cohort detail.

## Exact source citations

- src/farmbench/tools/registry/foundation.ts#herdStatus#foundationToolEntries
- src/farmbench/engine/livestock-depth.ts#bodyConditionScore#bcsTrend
- src/farmbench/engine/livestock-reserves.ts#reserveQualityReport#reserveCoverageDays

## Evidence labels

**source-verified** throughout; no **runtime-probed** claim.

## Stage-specific finding

- **BC-02 (Medium):** tier visibility gated behind realism detail.
