# Findings and fixes

Ranked by severity. Evidence class `source-verified`. No runtime probe was authorized.

## F-08-1 (Medium) Owner-exhausted pauses restart their TTL every Night, bypassing the 21-day cap

- Evidence class: `source-verified`.
- File/symbol: `src/farmbench/engine/scheduler/index.ts` (2163-2175).
- Why: when the owner is paused for `operator_exhausted` and the owner is still unavailable, the Night pass rewrites `pausedDay`/`pausedYearIndex` to the current clock every night. `pausedDays` therefore resets to 0 each night, `AUTO_CANCEL_PAUSED_DAYS` is never reached, and the order (and any bound machine) is never auto-cancelled or released. `lat.md/scheduler.md#Carry-over and resume` states the TTL applies to every paused status.
- Fix: record the original pause start once (only when it is null or when the pause kind changes) and let the TTL run; use a separate field for "owner still unavailable" if that needs to be tracked.
- Regression: positive — an owner-exhausted order paused on day 10 is cancelled on day 31 even if the owner stays exhausted. Negative — a normal weather pause still resumes when conditions clear.

## F-08-2 (Low) Machine hold is one day longer than documented

- Evidence class: `source-verified`.
- File/symbol: `src/farmbench/engine/scheduler/carry-over.ts#isStale` (395-405); `#MACHINE_HOLD_DAYS` (92-93).
- Why: `isStale` returns `pausedDays(...) > MACHINE_HOLD_DAYS`, so at exactly 5 paused days the machine is still held and is released only on day 6. The doc says the hold is 5 days (`lat.md/scheduler.md#Carry-over and resume`).
- Fix: use `>=` if the hold is inclusive of day 5, or change the documented value.
- Regression: positive — a machine is released at day 5. Negative — it is not released at day 4.

## F-08-3 (Low) Two-argument overloads silently reset at the year boundary

- Evidence class: `source-verified`.
- File/symbol: `carry-over.ts#pausedDays` (369-393), `#overdueDays` (512-533), `#resumeWindowOpen` (550-564).
- Why: when `currentYearIndex` is omitted, the functions subtract crop-year days only (`currentDay - pausedDay`), so a pause spanning day 365→1 appears to jump backwards and clamps to 0. They are exported and documented as legacy forms. Every live caller currently passes the year, so this is latent, not active.
- Fix: remove the 2-argument overloads or make the year index required; at minimum mark them deprecated and add a test that they are never called without a year.
- Regression: positive — a pause from year 0 day 360 to year 1 day 5 reports 10 days. Negative — same-year math is unchanged.

## F-08-4 (Low) Unanchored due dates are treated as year 0

- Evidence class: `source-verified`.
- File/symbol: `src/farmbench/engine/scheduler/work-orders.ts#absoluteDueDay` (1522-1532); anchoring in `scheduler/index.ts` (2182-2193).
- Why: `absoluteRunDay(order.dueYearIndex ?? 0, order.dueDay)`. In a multi-year run, a dated order created in year 1 with `dueYearIndex == null` is measured against year 0 and appears a full year overdue until the Night pass anchors it to the current year. Observation and resume tools that call `isOverdue` before Night can report a false overdue. Not reachable in a single 365-day season (year index stays 0).
- Fix: anchor `dueYearIndex` at order creation from the creating clock, and keep the Night anchoring only as a repair for legacy orders.
- Regression: positive — an order created in year 1 with a future due day is not overdue. Negative — a genuinely past due order is still overdue.

## F-08-5 (Low) Inconsistent boundary semantics between pause TTL and overdue horizon

- Evidence class: `source-verified`.
- File/symbol: `carry-over.ts#isPastAutoCancelThreshold` (105-107) and `#overdueCancelDue` (539-548).
- Why: the pause cap cancels at `days >= 21` while the overdue cap cancels at `days > 21`, so the two "21-day" limits differ by one day at the boundary.
- Fix: pick one comparator and document it.
