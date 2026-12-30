# Mowing blackout

## Scope

mowing a field that is in bloom; does it actually blackout nectar and reduce honey gain, or is it cosmetic?

## What works

- `bloomBonusForField` returns `nectarMultiplier: 0.3` (the dearth floor) and `blooming: false` for any field cut within `FORAGE_CUT_NECTAR_WINDOW_DAYS` (45), overriding anthesis (`src/farmbench/engine/apiary-quality.ts#bloomBonusForField`). `evidence: source-verified, runtime-probed` (P2).
- The tick routes that dearth floor into `bloomMultiplier` for a seamed colony and increments `forageDearthTicks`, so the blackout is real state, not a notice (`src/farmbench/engine/bees.ts`, `createApiarySystem`). `evidence: source-verified`.
- Measured effect (same seed, day 150, same weather): flowering canola field 0.21040 kg honey/day; the same field cut 5 days earlier 0.05050 kg/day (4.2× collapse). At 45 days after the cut the shot returns to 0.21040 kg/day. `evidence: runtime-probed` (P2).
- Two mowing paths stamp `field.lastForageCutDay`/`lastForageCutYearIndex`: `manage_pasture action=cut` (`src/farmbench/tools/registry/field-work.ts`) and `manage_forage action=create ... operation=mow_forage` (`src/farmbench/engine/forage.ts#beginForageCut`). `evidence: source-verified, runtime-probed` (P5: cut stamped day 1, readout `cutBlackoutUntilDay: 46`).
- The readouts surface the blackout: `get_field_status` → `nectarWindow: {bloomActive:false, cutBlackoutUntilDay, basis: "flower strip mown with the forage: dearth rations until regrowth"}`; `apiaryObservationProjection` sets `nectarBlackout: true` and the same window. `evidence: source-verified, runtime-probed` (P5).
- `manage_forage`/`handle_forage`'s mow path accepts a matching alfalfa or cover-mix stand (both are `BLOOM_CROPS`), so an in-bloom forage crop genuinely can be mown and blacked out. `evidence: source-verified (forage.ts#forageCutBlockReason, beginForageCut)`.

## What is broken or missing

1. **[Medium] A blooming cash crop cannot be mown.** The only mowing operations are `manage_pasture action=cut` (refuses a field carrying a crop: `FIELD_HAS_CROP` on assign and `INSUFFICIENT_FORAGE` on cut — verified P4) and `manage_forage mow_forage` (forage crops only: alfalfa, cover_mix). There is no tool that cuts a flowering canola/sunflower/cut-flowers stand. `terminate_crop` clears the stand (`src/farmbench/engine/crop-completion.ts`, `effectData.kind === 'terminate_crop'`) but does not stamp a dated 45-day window; it drops the colony to the bare-field 0.7 multiplier indefinitely until a new stand exists. So the prompt's "mowing a field that is in bloom" scenario is only playable for pasture/forage. `evidence: source-verified, runtime-probed` (P4).
2. **[Low] `manage_bees action=forage_report` ignores the blackout.** It computes `bloomingFromFields` from `stand.stage === 'flowering'` without consulting `bloomBonusForField` or `lastForageCutDay`, so it reports `blooming: true` on a mown field where the tick charges the dearth floor. `evidence: source-verified` (`registry-livestock-bees-actions.ts`, `manageBeesForageReport`).
3. **[Low] The blackout's enabling tool hint is wrong.** Both `fieldNectarWindow` and `apiaryObservationProjection` return `enablingTool: 'harvest_field'` while in blackout (`src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/apiary-quality.ts`). `harvest_field` neither mows nor clears a blackout; the relevant tools are `manage_pasture`/`manage_forage` (or `get_field_status` for reads). `evidence: source-verified`.
4. **[Low] `cutBlackoutUntilDay` is not year-normalised** (see `03-calendar-windows.md`). `evidence: source-verified`.
5. **[Low] Only one cut is remembered per field** (`lastForageCutDay`/`lastForageCutYearIndex`), so a second cut overwrites the first; acceptable, but the annual cut guard means an agent can only cut once per crop year anyway (`forage.ts#forageCutBlockReason`). `evidence: source-verified`.

## Status

- Evidence classes: `doc-verified`, `source-verified`, `runtime-probed`.
- Outcome: **The blackout is live and consequential for pasture/forage, but the cash-crop mowing case is unreachable**; fix F2.
