# Findings and fixes — year-boundary carryover

Severity: **High** = caps/TTL reset at the boundary on a normal path; **Medium** = reachable edge defect or agent-invisible guarantee; **Low** = doc/convention drift. All **source-verified**; no runtime probe (bun unavailable).

## F1 (Medium) — carryover values are not exposed to the agent

**Evidence.** `buildObservation` (`engine/observe.ts:2280`) has no `pausedDays`, `overdueBumps`, `machineHoldRemainingDays` or `resumeTelemetry` field (grep of `observe.ts` for those symbols is empty). The persona cannot diff work-order/lifecycle state across the boundary through the public tool surface.

**Fix.** Add a `carryover` block to `Observation` with per-order `{status, pausedDays, machineHoldRemainingDays, overdueDays, overdueBumps, bumpCap: OVERDUE_BUMP_CAP, autoCancelDays: AUTO_CANCEL_PAUSED_DAYS, windowOpen}` computed with `state.clock.yearIndex`.

## F2 (Low) — optional year-index arguments are a latent boundary trap

**Evidence.** `pausedDays` (`carry-over.ts:260-277`), `overdueDays` (`:402-417`), `resumeWindowOpen` (`:438-448`) and `isStale` (`:280-289`) all accept `currentYearIndex?` and fall back to crop-year subtraction when omitted (`:269-271`, `:411-413`, `:444`). All current live callers pass it, but nothing enforces this for future callers.

**Fix.** Require the year index in the signature (update tests/callers) or throw when a non-initial clock is detected without it.

## F3 (Low) — nullable pause/due year indices skip aging on legacy state

**Evidence.** `pausedDays` returns 0 when `order.pausedDay === null || order.pausedYearIndex === null` (`carry-over.ts:268`); `overdueDays` returns 0 when `dueDay === null` (`:410`), and `absoluteDueDay` uses `dueYearIndex ?? 0` (`work-orders.ts:1295`). The Night path re-anchors `dueYearIndex` at `scheduler/index.ts:1933-1941`, but a paused order with null `pausedYearIndex` ages as 0 indefinitely until a new pause stamps it.

**Fix.** Backfill `pausedYearIndex` from the current clock on state load/migration and treat null as an invariant violation for paused orders.

## F4 (Low) — hold convention and manual-resume policy are undocumented to the agent

**Evidence.** `isStale` uses `> MACHINE_HOLD_DAYS` (`carry-over.ts:288`), so exactly 5 days is still held; `lat.md/scheduler.md` says "5 days" without the boundary convention. `resumeContextFor` sets `allowOperatorResume: true` and `operatorAvailable: true` for tool calls (`tools/registry/scheduler.ts:1411-1414`), unlike the Night path, with no visible `source` in the decision data.

**Fix.** Document `> 5` in the doc, and include `{source, allowOperatorResume}` in the tool result data.

## Verified working (not findings)

- `autoResumeDecision` has four live caller sites (`tools/registry/scheduler.ts:347,1105,1245`; `scheduler/index.ts:2004`) and is not orphaned.
- All live callers pass `clock.yearIndex`; TTL/overdue/window math uses `absoluteRunDay`.
- `OVERDUE_BUMP_CAP = 7` is enforced with a persisted counter and the Night notice reflects cap exhaustion.
- `MACHINE_HOLD_DAYS = 5` and `AUTO_CANCEL_PAUSED_DAYS = 21` share the same absolute-day comparators on read and mutate paths.
- `financialLifecyclesNight` is live (`finance-system.ts:119`) and its domain helpers use `(yearIndex, day)` expiry comparisons.
