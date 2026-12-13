# Stage 4 - Compliance and deadlines

**Verdict: Fully functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Do the 3-turn/60-day rules govern finished compost, and does a missed deadline produce a specific, dated, non-destructive penalty with a next tool?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| Finished-compost gates | `cured` requires `turnCount >= COMPOST_TURNS_REQUIRED` and age >= `COMPOST_CURE_DAYS` (`manure-storage.ts:645-651`); `applyFinishedCompost` refuses `NOT_READY` (`:996`). |
| Turn pacing | 7-day minimum interval (`:949-953`), so 3 turns span at least 14 days and the 60-day cure dominates. |
| Labour | Cure posts accumulated hours to `labor` (`:652-667`). |
| Alerts | `manure:turn_due:<id>` once a turn is due (7 days, turns < 3) and `manure:cured:<id>` when ready, both enabling `manage_manure` (`:1248-1277`). |
| Farm-level compliance | MMP/construction review deadlines apply to the farm's AU and post real penalties via `sweepMmpDeadlines` (`src/farmbench/engine/finance/lending-night.ts:129`). |
| Exact symbols | `COMPOST_TURNS_REQUIRED`, `COMPOST_CURE_DAYS`, `manureAlerts`, `sweepMmpDeadlines`. |

## Trace

1. Cure is impossible before both thresholds, and application is refused before cure.
2. The alert surface names the due turn and the ready windrow with the enabling tool.
3. MMP deadlines are separate and live.

## What holds

- Finished compost is gated by both thresholds.
- Turn-due and ready states are alerted with the tool.
- No silent notice: the state is published.

## Gaps

- No priced penalty for an abandoned windrow (mass sits, no cost beyond the alert). It is not a regulatory deadline, so this is a Low observability note rather than a finding.

## Finding links

None new.
