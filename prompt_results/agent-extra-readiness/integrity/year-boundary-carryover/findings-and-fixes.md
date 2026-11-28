# Findings and fixes — year-boundary carryover

Severity: **High** = caps/TTL reset at the boundary on a normal path; **Medium** = reachable edge defect or agent-invisible guarantee; **Low** = convention/doc drift. Evidence labels: all findings `source-verified` (current file/symbol + live-caller chain); no `runtime-probed` result (`bun` unavailable; Node 26 only).

## F1 (Medium) — carryover values are not exposed to the agent

**Evidence (`source-verified`).** `src/farmbench/engine/observe.ts#buildObservation` has no `pausedDays`, `overdueBumps`, `machineHoldRemainingDays` or resume-telemetry field (grep of `observe.ts` for those symbols is empty). The persona cannot diff work-order/lifecycle state across day 365 through the public tool surface. `src/farmbench/tools/input-schema-fallbacks.ts` resolves enabling tools, but no tool returns carryover data.

**Fix.** Add a `carryover` block to `Observation` with per-order `{status, pausedDays, machineHoldRemainingDays, overdueDays, overdueBumps, bumpCap: OVERDUE_BUMP_CAP, autoCancelDays: AUTO_CANCEL_PAUSED_DAYS, windowOpen}` computed from `state.clock.yearIndex`, plus lifecycle ages keyed by `(yearIndex, day)`.

## F2 (Low) — optional year-index arguments are a latent boundary trap

**Evidence (`source-verified`).** `pausedDays` (`carry-over.ts:260-277`), `overdueDays` (`:402-417`), `resumeWindowOpen` (`:438-448`) and `isStale` (`:280-289`) all accept `currentYearIndex?` and fall back to crop-year subtraction when omitted (`:269-271`, `:411-413`, `:444`). All current live callers (`scheduler/index.ts:1445,1526`; `tools/registry/scheduler.ts:354,1112,1252`) pass it, but nothing enforces this for future callers.

**Fix.** Require the year index in the signatures (update callers/tests) or throw when a non-initial clock is detected without it.

## F3 (Low) — nullable pause/due year indices skip aging on legacy state

**Evidence (`source-verified`).** `pausedDays` returns 0 when `order.pausedDay === null || order.pausedYearIndex === null` (`carry-over.ts:268`); `overdueDays` returns 0 when `dueDay === null` (`:410`); `absoluteDueDay` (`work-orders.ts:1293`) uses `dueYearIndex ?? 0`. The Night path re-anchors `dueYearIndex` in `scheduler/index.ts`, but a paused order with null `pausedYearIndex` ages as 0 indefinitely until a new pause stamps it.

**Fix.** Backfill `pausedYearIndex`/`dueYearIndex` from the current clock on state load/migration and treat null year indices as an invariant violation for paused/dated orders.

## F4 (Low) — hold convention and manual-resume policy are undocumented to the agent

**Evidence (`source-verified`).** `isStale` uses `> MACHINE_HOLD_DAYS` (`carry-over.ts:288`), so exactly 5 days is still held; `lat.md/scheduler.md` says "5 days" without the boundary convention. `resumeContextFor` sets `allowOperatorResume: true` and `operatorAvailable: true` for scheduler tool calls (`tools/registry/scheduler.ts`, the three call sites above), unlike the Night path, with no visible `source` field in the decision data.

**Fix.** Document `> 5` in `lat.md/scheduler.md` (doc change outside this deliverable's scope) and include `{source, allowOperatorResume, operatorAvailable}` in the tool result data.

## Verified working (not findings)

- `autoResumeDecision` has **five** live callers (`tools/registry/scheduler.ts:354,1112,1252`; `scheduler/index.ts:1445,1526`) and is not orphaned (`source-verified`).
- All live callers pass `clock.yearIndex`; TTL/overdue/window math uses `absoluteRunDay` (`calendar.ts:94`) (`source-verified`).
- `OVERDUE_BUMP_CAP = 7` is enforced with a persisted counter and the Night notice reflects cap exhaustion (`source-verified`).
- `MACHINE_HOLD_DAYS = 5` and `AUTO_CANCEL_PAUSED_DAYS = 21` share the same absolute-day comparators on read and mutate paths (`source-verified`).
- `financialLifecyclesNight` is live (`finance-system.ts:119`) and its domain helpers use `(yearIndex, day)` expiry comparisons (`source-verified`).

## Now-fixed since the prior audit

None for this lens. The Nov 28 commit to `lat.md/scheduler.md` did not add the strict-`>` boundary convention (F4), and no commit touched `carry-over.ts`, `work-orders.ts`, `calendar.ts` or carryover observability.
