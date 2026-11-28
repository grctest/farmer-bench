# Stage 2 — Deadline

**Verdict: works.** The close-out window is real, year-scoped and enforced at Night. **[source-verified]**

**Design intent.** `lat.md/land-water.md#Irrigation hazards and frost`: the system is "overdue past `WINTERISATION_DEADLINE_DAY`", and the priced close-out stays cheaper than the avoided burst.

**Current source trace.**
- `water-rights.ts#WINTERISATION_DEADLINE_DAY = 280` (645), `#WINTERISATION_COST_CENTS = 6_000` (656), `#BURST_PIPE_REPAIR_COST_CENTS = 65_000` (659), `#BURST_REPAIR_WINDOW_DAYS = 21` (662).
- `#winterisationStatus` (677-693): `winterised` is true when `winterisedYearIndex > yearIndex`, or the same year with `winterisedDay <= day`; `overdue = !winterised && day > 280`; returns `dueDay: 280`.
- Recomputed from persisted field state at Night (`agronomy-field-weather.ts:209-218`), at work-order creation (`registry-work-orders.ts:1894-1903`) and in the status tool (`registry/infrastructure.ts:506+`).
- `#applyWinteriseCompletion` (841-863) stamps `winterisedYearIndex`/`winterisedDay`; live callers are crop-work-order completion and the direct no-machine path in `createWinteriseIrrigationWorkOrder`.

**Runtime probe.** Deadline 280, repair 65,000, window 21; `overdue@281=true`; a day-250 stamp makes `overdue=false` at day 281. **[runtime-probed]**

**What works / gaps.** A close-out booked late still counts once completed (documented at `registry-work-orders.ts:1892-1893`), so the "deadline" is a pricing/notice boundary rather than a hard lock on the action. The agent sees the clock before it lapses and the overdue alert fires. No blocker.

**Fix (optional, Low).** Surface a `daysUntil` countdown in the evening prompt (`providers/prompt.ts#buildDayPrompt`); the status tool already publishes it.
