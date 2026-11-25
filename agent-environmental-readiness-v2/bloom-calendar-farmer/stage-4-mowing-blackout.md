# Stage 4 — Mowing blackout (bloom-calendar)

**Status: working, with a narrow trigger.** Mowing a field that has a forage-cut stamp blackouts nectar through the same bonus factor.

## Design intent

`lat.md/land-water.md#Crop history and rotation` covers field management history; prompt §3.4 asks whether mowing a blooming field actually reduces honey gain.

## What works

- `manage_pasture` writes `lastForageCutYearIndex`/`lastForageCutDay` on the field (`src/farmbench/tools/registry/field-work.ts:1097-1105`); the forage system writes the same stamps (`src/farmbench/engine/forage.ts:245-248`). Field state declares them (`src/farmbench/engine/state/field-state.ts:86-87`).
- `createApiarySystem` passes `cutOrdinal = lastForageCutYearIndex*365 + lastForageCutDay` and `clockOrdinal` to `bloomBonusForField` (`src/farmbench/engine/bees.ts:925-932`).
- `bloomBonusForField` returns `nectarMultiplier 0.7, blooming:false` inside the 45-day window (`apiary-quality.ts:710-721`); with `blooming:false`, `forageIndex` applies the `FORAGE_DEARTH_FLOOR=0.3` (`apiary-quality.ts:393`), so honey gain drops to roughly 20% of a blooming baseline.

## What is broken / missing

- The blackout is driven only by the **forage-cut stamp**. Terminating or otherwise mowing a flowering stand through a different work order does not stamp the field, so nectar is not blacked out.
- The 0.7 multiplier is a discount, not a hard blackout; combined with the dearth floor the effect is large but bounded, which should be documented.

## How to fix

Stamp `lastForageCutDay` on any field operation that terminates or mows a standing crop (centralize in the work-order completion path), and document the resulting 0.7 × 0.3 nectar multiplier.
