# Stage 2 — Scheduling — preventive herd-health farmer

**Stage verdict: Fully functional by source.** Evidence: **source-verified**; runtime **not re-probed**.

## Evidence matrix

| Public tool / action | Registration | Handler → engine mutation | Gates | Evidence class |
|---|---|---|---|---|
| `schedule_health_programme kind=...` | `tools/registry/herd-health.ts#herdHealthToolEntries` | `engine/herd-health-programme.ts#scheduleHealthProgramme:97` | task IDs, intervals, reschedule identity, caps, due-date/year boundaries, free scheduling | source-verified |

## Complete trace

Interval/due arithmetic, reschedule identity and record caps are state-derived. Diagnostics are gated by `taskIsDue` (`TASK_NOT_DUE` result) rather than running early. No stage-2 finding is open.

No findings raised in this stage. See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Historical stage analysis above is retained; no runtime probe was run.
