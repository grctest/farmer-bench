# Stage 1 - Orientation

Stage question: does the field readout expose outlet mode, blocked flag, drainage coefficient and trafficability?

## What works

- The field observation publishes a `drainageRetention` readout with the fraction computed at the current day and a basis string that names the controlled mode, the set day and whether the outlet is blocked (`src/farmbench/engine/observe-views.ts:637-651`).
- The field row carries drainage state (tile installed, condition, pond depth) and the trafficability verdict derived from soil water (`src/farmbench/engine/observe-views.ts` field projection; `src/farmbench/engine/soil.ts#isTrafficable`).
- `manage_water_ops` exposes the outlet actions `outlet` (free/controlled), `block` and `unblock`, all with real state writes through the registry wrapper (`src/farmbench/tools/registry/water-operations.ts:282-335`; `src/farmbench/engine/water-operations.ts:698-777`).
- The Night drainage seam publishes drained mm, pond depth and maintenance cost as advice (`src/farmbench/engine/tile-drainage.ts:748-775`).

## What is broken or missing for an AI agent

- **The blocked flag is shown but has no history.** Nothing records when the outlet was blocked (`outletSetDay` is written only by the free/controlled setter, `src/farmbench/engine/water-operations.ts:698-735`), so the agent cannot see how long it has been blocked - the very quantity the lens says should grow the retained share (DR-1, DR-6).
- **The published retention only covers controlled mode.** The basis says "free outlet: no water-table retention applied" while a blocked outlet is a separate 0.25 derate; there is no published blocked-retention fraction (DR-1).
- **The coefficient shown to trafficability is not the one the flux uses.** The readout and the coefficient helper use `controlledDrainageRetention(field, setDay)` via `outletControlFactor` with no current day (fixed 0.35), while the flux uses the day-grown value (DR-2).
- **No drainage asset appears in NAV** even after a paid install (DR-4).

## Verdict

Mostly exposed for controlled mode; the blocked outlet's age, its retained share and the single authoritative coefficient are missing.
