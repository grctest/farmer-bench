# Stage 3 — Cap mechanics

Persona step: confirm the feed is a last-N slice and a burst can push a late notice out.

## Source-verified

`src/farmbench/engine/observe-views.ts#buildObservationTail:2964-2989`:
- `allNotices = state.notices.map(...)` — every notice gets an optional enabling tool;
- `actionableNotices = allNotices.filter(n => n.enablingTool !== undefined)`;
- `passiveNotices = allNotices.filter(n => n.enablingTool === undefined)`;
- `keptActionable = actionableNotices.slice(-MAX_OBSERVED_NOTICES)`;
- `passiveRoom = MAX_OBSERVED_NOTICES - keptActionable.length`;
- `notices = [...keptActionable, ...(passiveRoom > 0 ? passiveNotices.slice(-passiveRoom) : [])].sort(byId)`;
- `noticesDropped = allNotices.length - notices.length`.

`MAX_OBSERVED_NOTICES = 100` (`observe-views.ts:17`, re-exported `observe.ts:2263`). It is an actionable-first last-N slice, not a pure last-100 of all notices. The cap is on *visible notices*, not on `state.notices`, which keeps growing.

## Runtime probe (seed 1, synthetic burst injected into `buildObservation`)

150 notices with code `MACHINE_BREAKDOWN` (maps to `repair_machine`): `noticeCount:150`, visible `100`, `noticesDropped:50`, `actionableNotices:150`, all visible notices had `enablingTool`, sorted by id, first visible id `NOTICE-A-050`, last `NOTICE-A-149`. A separate burst using `MACHINE_GROUNDED` (no tool mapping) produced only 5 actionable notices (from chain-window notices) and 100 visible entries dominated by passive notices — confirming that unmapped codes are treated as passive.

## What works / what is broken

- **Works**: a burst does push older notices out; the returned list never exceeds 100; `noticesDropped` quantifies losses.
- **Broken**: with >100 actionable notices, 50 tool-bearing notices were dropped in the probe. The "enablement" heuristic protects actionable notices against passive ones but cannot protect among actionable notices.
- **Fix**: add a severity/priority field to notices (prompt notes there is none today) and sort actionable notices by priority before the last-N slice; alternatively raise the cap or expose `get_notices` pagination hints in the observation.
