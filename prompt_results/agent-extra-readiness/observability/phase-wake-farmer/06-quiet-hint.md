# Stage 6 - Quiet hint

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

`src/farmbench/engine/realism/zone-observation.ts#quietDayHint` (zone-observation.ts:107-132) returns null when:

- any non-terminal work order exists (108-111);
- any obligation or scheduled item is due within three days, including overdue ones (daysUntil <= 3) (112-126);
- any zone/pen alert is warn or critical (127-130).

It is consumed by the clock tool (clock.ts:101) and by the dispatcher (dispatcher.ts:1675, `quietDay: quietDayHint(nextState) !== null`), so it is live.

## What is broken or missing

- It ignores the merged alert list entirely except zone alerts: a warn-level farm alert (low cash, power outage, pest threshold, contamination notice) does not suppress "Quiet day". The persona's exact worry - a warning present while the hint claims quiet - reproduces for any non-zone warning.
- It ignores notices (including actionable ones with enabling tools).
- It only checks obligations/scheduled for near deadlines; named deadlines (lease notice, RMA cutoff) are not considered, so a quiet hint can appear the day before a named deadline.
- The obligation wrap arithmetic assumes a 365-day year without using `absoluteRunDay`, duplicating calendar logic (114-125).

## Fix

- Derive quietness from the observation, not a subset of state: null if any alert is warn-or-worse, any actionable notice exists, or any `deadlines` row is within three days. Use `absoluteRunDay` for the day math.
