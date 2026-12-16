# Stage 1 - Orientation

## What works (source-verified)

- Daily weather (tMax/tMin, humidity, wind) is in the observation and forecast; herd status shows welfare band and health.
- The observation projects THI and cold danger per herd (`observe-views.ts` lines 4145-4160) and the foundation read does the same (`foundation.ts` lines 570-585), so the agent sees index values, not only bands.
- `get_climate` gives the regime; the livestock guide describes heat/cold danger terms.

## Gaps for an agent

- The danger booleans (`heatDanger`, `coldDanger`) are bare booleans without an enabling tool or a numeric margin, so the agent knows *that* it is dangerous, not *how far* past the threshold or what to do (Medium).
- The thresholds are not published in the guide (Low).

## Verdict

**Exposed and functional**.
