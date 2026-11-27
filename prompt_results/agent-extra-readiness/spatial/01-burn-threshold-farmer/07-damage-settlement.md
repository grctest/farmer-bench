# Stage 7 — Damage settlement

## Question

Does a burned or spray-damaged cell reduce `qDayRollup` quality, yield or NAV in the same seeded run?

## Intended contract (docs)

`lat.md/spatial-internals.md#Cell kernels` (line 11) says `closeDayCell` closes the day as `q_day = prod Q_c^s_c`, with burn thresholds keeping per-cell means from reproducing the whole-field burn bug. `lat.md/spatial-internals.md#Cell nutrient and spray health` (line 47) says `qDayForCell` plus `qDayRollup` aggregate cell quality. `lat.md/finance-night.md` / `lat.md/crop-operations.md#Nutrient uptake and settlement` (lines 13–17) tie nutrient quality into harvest settlement.

## What works

- `qDayRollup` is live at the Night close: `src/farmbench/engine/spatial/grid-tick.ts#closeNightChunks:652` computes `rollup.byZone`/`rollup.field` and returns them as `qDayByZone`/`fieldQDay` (`:658-663`), pushed into `GridFieldStats` by `applyGridTickToState:737-750`.
- The legacy scalar path does settle burn: `crop-nutrients.ts#applyCropNutrientUptake:270-279` multiplies `nutrientQuality` by the burn factors, and `src/farmbench/engine/agronomy.ts:1111` debits physical quality by `field.sprayDamage` in the yield chain.

## What is broken or missing for an AI agent

- **`fieldQDay`/`qDayByZone` never leave the grid module.** `applyGridTickToState:825` stores them in module-local `lastStats`; the only accessor is `lastGridTickStats():166`, whose callers are `tests/unit/engine/grid-tick-wiring.test.ts` and `tests/unit/engine/realism-materialization.test.ts` — no production consumer (repo-wide grep). `applyGridTickToState` returns `{...state, notices}` (`:827`), so no quality field is written to `FarmState`. Burn damage therefore cannot reduce quality, yield or NAV in a realism run.
- **Zone spray damage does not reach the yield path.** `applySprayToZones` writes `zone.sprayDamage` (`spatial-nutrients-spray-health.ts:824`) → `writeZonePlots:495-513` → `zones[].sprayDamage`, but `src/farmbench/engine/crop-zones.ts` never reads `sprayDamage` for zone yield (`advanceZoneTick:545-566` builds quality from caller inputs, all default 1 in the realism zone lifecycle). Only the legacy `field.sprayDamage` is debited at `agronomy.ts:1111`.
- **The grid's physical-quality channel ignores spray entirely.** `grid-tick.ts:497-505` passes `physicalQuality: Math.max(0, 1 - 0.5*delta.hailSwath01)` — hail only; the source comment at `:381-383` admits "per-cell pest/spray wiring belongs to §D/§E" (which is not wired). `kernels.ts#sprayDepositCell:200` has no caller (stage 5).
- **Probe confirms flat quality:** `[evidence/probe-apply.json](evidence/probe-apply.json)` control and fertilize runs both report `qDay: 1` before and after 48 ticks despite nutrient-state changes; `[evidence/probe-orientation.json](evidence/probe-orientation.json)` shows no qDay/sprayDamage in any observation tool.

## Fix

1. Commit Night-close quality into state: add `field.qDayByZone`/`field.fieldQDay` in `applyGridTickToState:737-750` and have the agronomy quality/yield path multiply by `fieldQDay` (or zone mean) before settlement.
2. In `writeZonePlots`, also fold `zone.sprayDamage` into the corresponding zone's physical-quality input so `crop-zones.ts#advanceZoneTick` receives a non-neutral `physicalQuality` at harvest.
3. Call `kernels.ts#sprayDepositCell` in `updateDirtyChunks` so per-cell spray deposit debits physical quality, replacing the hail-only value at `grid-tick.ts:502`.
4. Expose `fieldQDay`/`qDayByZone` through observation (stage 1) and add a seeded test asserting NAV/yield drops after a burned pass.

## Evidence citations

`src/farmbench/engine/spatial/grid-tick.ts#closeNightChunks:541-664`, `#applyGridTickToState:673-828`, `#lastGridTickStats:166`; `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayRollup:1147`; `src/farmbench/engine/crop-zones.ts#advanceZoneTick:526-567`; `src/farmbench/engine/agronomy.ts:1111`; `--seed 1` probe `probe-apply.json` (`qDay: 1` throughout).
