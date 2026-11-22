# Stage 4 — Growth: regrowth, parasite decay, grazing-days bounds, fence gating

## Intended behavior

Rested pasture should regrow, parasite burden should decay between grazings, and the number of grazing days available should be computable so an agent knows when to move or rest. `lat.md/livestock-systems.md#Housing and grazing` says `restPaddockGrowth` and `PARASITE_DECAY_PER_REST_DAY` "recover pasture between bouts" and `grazingDaysAvailable` "bounds a rotation"; `lat.md/crops.md#Intercropping and polyculture` says companion forage "respecting `PADDOCK_REST_DAYS_REQUIRED`". `lat.md/land-water.md#Farm utilities` says failed fences/gates refuse pasture assignment.

## What works now (verified, seed 1)

- Paddock regrowth and parasite decay are correct in the pure model: `restPaddockGrowth` regrows toward the ceiling using `paddockGrowthKgHa` (which is zero outside crop days 1-245), decays parasites by `PARASITE_DECAY_PER_REST_DAY = 0.95` per rest day, and raises residual toward 14 cm (`src/farmbench/engine/grazing.ts:274-323`, `:143-162`, `:91`).
- Field-pasture regrowth is genuinely wired on Night: `updateLivestock` adds `pastureGrowthKgHa(rain, soilN, stage)` to `field.forageKgHa` for every field with `pastureAcres > 0`, capped at 4,000 kg/ha (`src/farmbench/engine/livestock.ts:340-380`; `src/farmbench/engine/housing-grazing.ts:56-72`). PG-P4 confirms forage rose 1,500 → 1,521 kg/ha over six days with no planting.
- Failed fence/gate gating of pasture assignment is real and visible via returns (`PASTURE_ASSET_FAILED`) and `get_infrastructure_status` (`src/farmbench/tools/registry/field-work.ts:1057-1064`; `src/farmbench/tools/registry/infrastructure.ts:21-151`).
- Growth windows are explicit: `PASTURE_GROWTH_START_DAY = 1`, `PASTURE_GROWTH_END_DAY = 245`; `isPastureGrowingSeason` rejects out-of-range days (`src/farmbench/engine/grazing.ts:73-76`, `:125-137`).

## What is broken or missing now

1. **`grazingDaysAvailable` is dead code (PG-6, Medium).** No caller exists in `src` or `tests` (grep finds only the definition at `src/farmbench/engine/housing-grazing.ts:75`). The rotation bound the docs promise is never computed for an agent; there is no "grazing days remaining" readout anywhere in a tool result or observation.
2. **Night regrowth outpaces grazing offtake (PG-7, Medium).** In the tick, `availableKg = forageKgHa × pastureAcres × 0.25` but `wantedKg = head × daily_feed × 0.6 / 4` per phase and only the *first* pasture field is grazed (`src/farmbench/engine/livestock-tick.ts:539-566`); nightly regrowth adds ~3 kg/ha/day. PG-P4 shows standing forage *increasing* while a 40-head sheep herd on 40 acres starved. The growth and consumption curves are not calibrated against each other, so "rest back to growth" is real but irrelevant to herd survival.
3. **No rest clock on field pasture.** Field-based grazing (`src/farmbench/engine/livestock-tick.ts:539`) has no `restDays`, no residual check and no parasite state — the richer paddock recovery path is bypassed. `graze_cover_crop` borrows only `PADDOCK_REST_DAYS_REQUIRED` and applies it to the intercrop record, not to a generic pasture field (`src/farmbench/engine/intercropping.ts:146-233`).
4. **Parasite decay is unreachable in practice.** Because no paddock can be created (PG-2), `restPaddockGrowth`/`PARASITE_DECAY_PER_REST_DAY` never execute through a tool in a seed-1 run. The cover-grazing path records a rest date but no parasite load.
5. **Failed-fence condition is not agent-stageable.** Failures are rolled by `advanceInfrastructureNight` from the seed; there is no player tool to *report* a breach and no duty to "honour" a rest, so the gating fires as an opaque `PASTURE_ASSET_FAILED` rather than a decision the agent can plan around (PG-12, Low).

## Exact fixes

- Wire `grazingDaysAvailable` (`src/farmbench/engine/housing-grazing.ts:75`) into `manage_pasture action=status` and `buildObservation`, using the tick's own `utilizationPct = 25` so the published bound matches simulated offtake.
- Calibrate `pastureGrowthKgHa`/`paddockGrowthKgHa` against the tick's per-phase consumption so a sensibly stocked herd on standing pasture can maintain or improve condition; add a regression test asserting non-decreasing forage utilisation and non-collapsing herd health over 30 days at recommended AU/ha.
- Add `restDays`, `residualCm`, `parasiteLoad` to the field pasture seam (`FieldState.pasture*`), and have the livestock tick apply `checkRotation`/`restPaddockGrowth` to field pasture too, rather than bypassing them.
- Expose an explicit `report_infrastructure_failure`/`honour_rest` action if the strategy is meant to include breach and recovery decisions; otherwise surface the seeded failure as a dated observation alert with `enablingTool: 'repair_infrastructure_asset'`.
