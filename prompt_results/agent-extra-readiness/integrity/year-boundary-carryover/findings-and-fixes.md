# Findings and fixes

Ranked by severity. Evidence class `source-verified`. No runtime probe was authorized.

## F-08-1 (Medium) Owner-exhausted pauses restart their TTL every Night, bypassing the 21-day cap

- Evidence class: `source-verified`.
- File/symbol: `src/farmbench/engine/scheduler/index.ts` (2163-2175).
- Why: when the owner is paused for `operator_exhausted` and the owner is still unavailable, the Night pass rewrites `pausedDay`/`pausedYearIndex` to the current clock every night. `pausedDays` therefore resets to 0 each night, `AUTO_CANCEL_PAUSED_DAYS` is never reached, and the order (and any bound machine) is never auto-cancelled or released. `lat.md/scheduler.md#Carry-over and resume` states the TTL applies to every paused status.
- Fix: record the original pause start once (only when it is null or when the pause kind changes) and let the TTL run; use a separate field for "owner still unavailable" if that needs to be tracked.
- Regression: positive — an owner-exhausted order paused on day 10 is cancelled on day 31 even if the owner stays exhausted. Negative — a normal weather pause still resumes when conditions clear.
- Re-verified: `scheduler/index.ts:2147-2175` (source-verified). The TTL check at 2147-2162 runs before the rewrite at 2167-2175, so while the owner stays unavailable the largest age any path observes is one day; `releaseStaleMachine` at 2177-2181 consequently also never sees the machine hold expire, which widens the impact from "order not cancelled" to "bound machine never released".

## F-08-2 (Low) Machine hold is one day longer than documented

- Evidence class: `source-verified`.
- File/symbol: `src/farmbench/engine/scheduler/carry-over.ts#isStale` (395-405); `#MACHINE_HOLD_DAYS` (92-93).
- Why: `isStale` returns `pausedDays(...) > MACHINE_HOLD_DAYS`, so at exactly 5 paused days the machine is still held and is released only on day 6. The doc says the hold is 5 days (`lat.md/scheduler.md#Carry-over and resume`).
- Fix: use `>=` if the hold is inclusive of day 5, or change the documented value.
- Regression: positive — a machine is released at day 5. Negative — it is not released at day 4.
- Re-verified: `carry-over.ts:396-405` still uses strict `>` and `MACHINE_HOLD_DAYS` is still 5 at `:93`; `lat.md/scheduler.md:69` still says the hold is 5 (source-verified). Whether the intended hold is inclusive is a product decision, so this stays Low.

## F-08-3 (Low) Two-argument overloads silently reset at the year boundary

- Evidence class: `source-verified`.
- File/symbol: `carry-over.ts#pausedDays` (369-393), `#overdueDays` (512-533), `#resumeWindowOpen` (550-564).
- Why: when `currentYearIndex` is omitted, the functions subtract crop-year days only (`currentDay - pausedDay`), so a pause spanning day 365→1 appears to jump backwards and clamps to 0. They are exported and documented as legacy forms. Every live caller currently passes the year, so this is latent, not active.
- Fix: remove the 2-argument overloads or make the year index required; at minimum mark them deprecated and add a test that they are never called without a year.
- Regression: positive — a pause from year 0 day 360 to year 1 day 5 reports 10 days. Negative — same-year math is unchanged.
- Re-verified: `carry-over.ts:376-393`, `518-533` and `554-564` (source-verified). A grep over `src/farmbench` shows every live caller passes the clock year index (Night pass, observation and all resume tools); the 2-argument forms remain exported with no live caller. For `resumeWindowOpen` the 2-argument form simply compares `currentDay <= dueDay` (`:560`), so it also ignores `dueYearIndex` in any multi-year run, not only at the boundary.

## F-08-4 (Low) Unanchored due dates are treated as year 0

- Evidence class: `source-verified`.
- File/symbol: `src/farmbench/engine/scheduler/work-orders.ts#absoluteDueDay` (1522-1532); anchoring in `scheduler/index.ts` (2182-2193).
- Why: `absoluteRunDay(order.dueYearIndex ?? 0, order.dueDay)`. In a multi-year run, a dated order created in year 1 with `dueYearIndex == null` is measured against year 0 and appears a full year overdue until the Night pass anchors it to the current year. Observation and resume tools that call `isOverdue` before Night can report a false overdue. Not reachable in a single 365-day season (year index stays 0).
- Fix: anchor `dueYearIndex` at order creation from the creating clock, and keep the Night anchoring only as a repair for legacy orders.
- Regression: positive — an order created in year 1 with a future due day is not overdue. Negative — a genuinely past due order is still overdue.
- Re-verified: `work-orders.ts:1529-1532` still defaults the year to 0 and `scheduler/index.ts:2185-2193` still anchors only after the order is observed overdue at Night (source-verified).

## F-08-5 (Low) Inconsistent boundary semantics between pause TTL and overdue horizon

- Evidence class: `source-verified`.
- File/symbol: `carry-over.ts#isPastAutoCancelThreshold` (105-107) and `#overdueCancelDue` (539-548).
- Why: the pause cap cancels at `days >= 21` while the overdue cap cancels at `days > 21`, so the two "21-day" limits differ by one day at the boundary.
- Fix: pick one comparator and document it.
- Re-verified: `carry-over.ts:105-107` still uses `>=` and `:546` still uses `>` against `OVERDUE_AUTO_CANCEL_DAYS` (21, `:114`) (source-verified). The two numbers measure different things (pause age vs days past due), so documenting the intent is an acceptable fix; the overdue comment at `109-114` says the cap "mirrors" the pause cap, which is what makes the one-day difference look unintended.

## NEW-01 (Low) The announced single auto-cancel comparator is not used by the Night path

- Evidence class: `source-verified`.
- File/symbol: `src/farmbench/engine/scheduler/carry-over.ts#isPastAutoCancelThreshold` (98-107); Night caller `src/farmbench/engine/scheduler/index.ts` (2147-2152).
- Why: the doc comment on the helper and `lat.md/scheduler.md:69` state that the Night stale-cancel path and `autoResumeDecision` share the helper, but the Night path inlines `pausedDays(...) >= AUTO_CANCEL_PAUSED_DAYS` instead of calling it. The values agree today, so behaviour is correct, but the claimed single authority is false and a future change to the helper would silently diverge.
- Fix: call `isPastAutoCancelThreshold(pausedDays(...))` at `scheduler/index.ts:2150`, or remove the single-authority claim from the comment and the design doc.
- Regression: positive — changing the helper threshold changes both the Night cancel and the resume decision. Negative — the current 21-day behaviour is byte-identical.

## Enhancement pass summary

| ID | Disposition |
|---|---|
| F-08-1 | Confirmed (impact widened to the machine hold) |
| F-08-2 | Confirmed |
| F-08-3 | Confirmed |
| F-08-4 | Confirmed |
| F-08-5 | Confirmed |
| NEW-01 | New |

Totals: 5 confirmed, 0 corrected, 0 invalidated, 1 new. All evidence is `source-verified`; runtime was not re-probed. Overall verdict unchanged: Partially functional.
