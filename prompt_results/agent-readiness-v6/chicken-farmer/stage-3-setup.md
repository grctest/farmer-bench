# Stage 3 - Setup

Question: are `manage_poultry` `register`, `set_eggs`, `place`, `light`, `molt` and `status`
exposed with full schema parity, and do the hatchery and layer Night passes run?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| One tool | `manage_poultry` | domain livestock, phase M/A/E | `src/farmbench/tools/registry/poultry.ts:23-32` | source-verified |
| Action enum | schema | register/set_eggs/place/light/molt/status | `src/farmbench/tools/registry/poultry.ts:37-49` | source-verified |
| Required alternatives | schema `allOf.anyOf` | herdId/herd_id and batchId/batch_id alternatives | `src/farmbench/tools/registry/poultry.ts:50-155` | source-verified |
| Register | engine | species layer/broiler, seeds point-of-lay layer batch | `src/farmbench/engine/poultry.ts:155-212` | source-verified |
| Set eggs | engine | incubator capacity 500 x 12 batches, 120c/egg | `src/farmbench/engine/poultry.ts:294-389`; constants `:35-43` | source-verified |
| Hatch | Night | 21 days, fertility draw, 8% contamination | `src/farmbench/engine/poultry.ts:392-459`; `:30` | source-verified |
| Place | engine | rearing batch, housing capacity, raises head | `src/farmbench/engine/poultry.ts:462-524` | source-verified |
| Light | engine | 8-18 hours, per batch or all eligible | `src/farmbench/engine/poultry.ts:531-579`; `:40-42` | source-verified |
| Molt | engine | 2,500c, 45-day recovery, 0.15 multiplier during molt | `src/farmbench/engine/poultry.ts:587-639`; `:33`, `:43`, `:703-708` | source-verified |
| Night caller | labor system | `advanceHatcheryNight`, `advanceLayerProgramNight` | `src/farmbench/engine/labor-system.ts:550-551` | source-verified |
| Owner-only reach | labor system | Night domain passes run without hired labour | `src/farmbench/engine/labor-system.ts:641-660` | source-verified |

## What works

- The tool is a single provider-visible entry with a complete action enum and required-argument alternatives for both camelCase and snake_case keys.
- `register` seeds a point-of-lay layer batch (backdated 126 days, with a clamp offset), so a bought pullet flock produces immediately instead of waiting 126 days.
- `set_eggs` plans multiple 500-egg batches in one call, charges per egg, and refuses when cash or batch capacity is short.
- `place` raises the herd head only after the housing capacity check; the Night passes are wired for both owner-only and hired-labour farms.

## What is broken or missing

- **Forced molt is a pure cost.** `startForcedMolt` charges 2,500c and stamps a molt; `layerProductionFactor` multiplies that batch by `0.15` until recovery (`poultry.ts:703-708`), `advanceLayerProgramNight` only restores shell quality by +4 after 45 days (`:845-863`), and the age curve is keyed to *placement*, never to the molt (`:662-682`). There is no post-molt lay reset or boost, so the action costs money, loses ~45 days of eggs and ends slightly worse on shell quality (molt -6, recovery +4).
- **Placement failure loses the enabling tool.** The engine returns `enablingTool: 'create_housing'` when no coop exists (`poultry.ts:484-494`), but the tool handler builds `{ state, code, data }` without it (`registry/poultry.ts:184-199`).
- **Register is irreversible.** There is no action to unregister, and a merged herd cannot split cohorts (stage 2), so a mistaken registration permanently changes production.
- **Molt charges per batch but the herd has one cycle.** With several laying batches the tool requires `batchId` (`BATCH_REQUIRED`), which is good, but `moltCount` is herd-level and the status does not say which batch molted.

## Verdict for this stage

Partially functional: incubation, placement, lighting and the Night wiring are real; molt is a net-negative advertised mechanic.

## Fixes

1. Make molt reset the batch's age basis (store a `moltLayResetDay` and let `layerAgeFactor` restart from the 45-day recovery) or raise the post-molt multiplier above 1 for a bounded window; otherwise remove the action.
2. Propagate `enablingTool` from the engine result in `place` (both the success hint and the failure).
3. Report per-batch molt state in `status` and allow a batch-scoped molt count.

## Regression scenarios

- Positive: setting 1,000 eggs plans two batches, charges 120,000c, and they hatch after 21 days with a recorded fertility draw.
- Negative: setting eggs beyond the incubator/batch cap is refused without charging; placing into a full coop returns `HOUSING_FULL` with `enablingTool: create_housing`.
- Negative: a molt cannot be started on a batch already molting, and a second batch requires `batchId`.
