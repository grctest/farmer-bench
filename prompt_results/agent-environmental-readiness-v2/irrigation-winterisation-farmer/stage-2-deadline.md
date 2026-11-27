# Stage 2 — Deadline

**Verdict: Works.** The close-out window is real, year-scoped and enforced at Night.

**Design intent.** `lat.md/land-water.md#Irrigation hazards and frost`: "marks a system overdue past `WINTERISATION_DEADLINE_DAY`" and the priced close-out stays cheaper than the avoided burst.

**Source-verified trace (S).**
- `water-rights.ts#WINTERISATION_DEADLINE_DAY = 280` (`:645`), `#WINTERISATION_COST_CENTS = 6_000` (`:656`), `#BURST_PIPE_REPAIR_COST_CENTS = 65_000` (`:659`).
- `water-rights.ts#winterisationStatus` (`:677-693`): `winterised` is true when `winterisedYearIndex > yearIndex` or same year with `winterisedDay <= day`; `overdue = !winterised && day > 280`; returns `dueDay: 280`.
- The status is recomputed from persisted field state at Night in `agronomy-field-weather.ts:209-218` and at tool time in `registry-work-orders.ts#createWinteriseIrrigationWorkOrder:1894-1903` and `registry/infrastructure.ts:506-515`.
- `applyWinteriseCompletion` (`water-rights.ts:841-863`) stamps `winterisedYearIndex`/`winterisedDay`; live callers are `crop-completion.ts:2667` (queued completion) and `registry-work-orders.ts:1993` (direct no-machine completion).

**Runtime probe (R).** Deadline 280, repair 65,000, window 21; `overdue@281=true`, `winterised@281` with a day-250 stamp → `overdue=false`.

**What works / gaps.** A winterisation booked late still counts once it completes (documented at `registry-work-orders.ts:1892-1893`) — realistic but means the "deadline" is a pricing/notice boundary, not a hard lock on the close-out action. No gap for the agent: the deadline is visible before it lapses and the overdue alert fires.

**Fix.** None required. Optional: expose a `daysUntil` deadline countdown in the evening prompt window (the status tool already publishes it) so a text-only agent sees the clock without an extra call (Low: `providers/prompt.ts#buildDayPrompt`).
