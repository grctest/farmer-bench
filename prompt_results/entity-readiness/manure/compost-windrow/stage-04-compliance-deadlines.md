# Stage 04 — Compliance and deadlines — compost windrow

Gate classification: **Partial (F-06, F-12)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: `COMPOST_TURNS_REQUIRED = 3`, `COMPOST_CURE_DAYS = 60` | `manure-storage.ts:50-51`, `:435-436` |
| source-verified: turn spacing 7 days | `manure-storage.ts:642-644` |
| source-verified/absent: no dated "turn overdue" or "cure due" notice | grep of `notice` emissions in `manure-storage.ts` shows only `MANURE_OVERFLOW` |
| source-verified: `applyFinishedCompost` checks only `cured` and field existence | `manure-storage.ts:671-679` |
| source-verified: MMP/waste deadlines are farm-level | `compliance.ts#sweepMmpDeadlines:562`, `waste-system.ts#advanceWasteNightTick:303` |

## Full implementation trace

Public tool/action: `manage_manure action:turn|apply`; `file_report`; `get_mmp_status`; `get_waste_status`.

Schema/registration: registered once; `NOT_READY`, `PREREQUISITE`, `NOT_FOUND` codes registered.

Availability: turn requires not-cured and ≥7 days; apply requires cured; no deadline tool.

Handler → engine mutation: turn stamps day/year; cure at Night; apply removes windrow and posts amendment.

Scheduler/Night: cure flips at Night; no compliance penalty tied to a missed turn or cure.

Observation/alert: status shows `turnCount`/`cured`; no due-date alert.

Ledger/NAV/settlement: no penalty posting for late turn; amendment cost posted on apply.

Invariants: windrow shape checked.

Evidence class: source-verified; no runtime probe.

## Conclusion

The 3-turn/60-day process requirement is a real state gate on `apply`, but there is no dated penalty or actionable notice for a missed turn or cure deadline, and `applyFinishedCompost` bypasses the MMP/setback compliance surface entirely.
