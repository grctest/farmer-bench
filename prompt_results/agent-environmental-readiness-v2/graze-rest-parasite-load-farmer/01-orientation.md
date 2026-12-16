# Stage 1 — Orientation

Question: does the paddock readout expose parasite load, days grazed and days rested before allocation?

## What works

- **source-verified** `PaddockState` carries `parasiteLoad`, `restDays`, forage and ceiling, and the paddock field observation (lat.md `livestock-systems#Housing and grazing`) publishes paddocks with their state; `get_herd_status` shows the assigned `paddockId`.
- **source-verified** `parasiteLoadForHerd(state, herd)` resolves the herd's paddock (assigned id, else housing id) and returns the load plus the derived intake factor, health penalty and FEC target, so the readout can show consequences.
- **source-verified** `graze_paddock`/`move_herd`/`rotate_pasture` are the allocation tools and the rotation rest gate is enforced.

## Gaps

- The paddock readout does not publish the derived `intakeFactor`/`healthPenaltyPerDay`/`fecTargetEpg` per herd, nor the projected load after N graze days.
- Days grazed is not persisted per paddock (only `restDays`), so the agent cannot see how the load got there.

## Fix

- `src/farmbench/engine/observe-views.ts`: publish per-paddock load, rest days, last graze day and the per-herd derived factors.
