# Stage 3 — Wet-ground compaction uplift

The compaction path looks wired on paper — `compactionUplift` is called on both planting and tillage work-order completion and writes `field.compaction` — but it is economically inert. The dry branch applies a few percent of state mutation that no yield code reads, and the wet branch can never fire because every gate tests a constant saturation value.

## What works

- `compactionUplift` (`src/farmbench/engine/soil-grading.ts:93-116`) is a real, bounded helper: implement weight and tyre pressure raise uplift, a traffic lane halves it (`:111-114`), the result is clamped to `[0, 0.25]` and quantized (`:115`). Its own unit test (`tests/unit/engine/soil-compaction.test.ts:8-33`) verifies heavy-wet > light-wet, laned < heavy-wet, and dry < heavy-wet.
- The helper has genuine production callers that mutate state:
  - Planting completion: `src/farmbench/engine/crop-completion.ts:671-705` computes `uplift` from work-order effect physics with machine-config fallback (`:674-699`) and writes `compaction: min(1, field.compaction + (wet?0.15:0) + uplift)` onto the field (`:700-705,728`).
  - Tillage completion: `src/farmbench/engine/crop-operations.ts:1000-1014` computes an uplift, applies a 0.7 relief times the tillage-policy compaction factor, and writes `compaction` (`:1037,1077`). A `till` order on a no-till field is refused (`:1000` context; `createOperationWorkOrder` gate at `tools/registry-work-orders.ts:190`).
- Post-harvest compaction relief is real state mutation too (`crop-completion.ts:773`: `compaction: (field.compaction ?? 0) * 0.7`).
- `compaction` is observable in `FieldObservation` (`observe.ts:185`, built at `:691-693`), so an agent can at least see that the number changed. [[lat.md/tool-catalog#Observation and memory]]

## What is broken or missing for an AI agent

- **The wet branch is unreachable (F-02).** `compactionUplift` tests `input.saturation > 0.85` (`soil-grading.ts:101`), but every production caller passes `field.soil.saturation` (`crop-completion.ts:698`; `crop-operations.ts:1006`), which is a texture constant of 0.415–0.51 pinned by `SOIL_NITROGEN_BASELINES` (`soil.ts:89-132`), copied once in `createSoil` (`:177-203`, saturation at `:198`) and never recomputed by `updateSoilWithFlux` (`:345-395`, saturation only read at `:385,388,394`). The extra `+ 0.15` wet penalty at `crop-completion.ts:703` and `crop-operations.ts:1008-1011` is therefore also permanently off. The test passes `saturation: 0.9` directly (`soil-compaction.test.ts:12,17,24`), so it proves the helper math but not that wet ground ever reaches it. [[lat.md/crops#Soil]]
- **`field.compaction` never affects yield (F-02).** A full search finds no read of `field.compaction` in `yield.ts`, `agronomy.ts`, `phenology.ts`, or any settlement path. Its only consumers are non-scoring reports: `runner/stewardship.ts:67` and `runner/conduct.ts:210,231`. So working wet ground mutates a number that cannot cost the agent a single bushel or cent — the documented "compaction drags yield" contract in [[lat.md/enterprise-economics#Varieties and soil grading]] is unmet.
- **Sibling wet gates are dead for the same reason.** `downForceEstablishmentFactor` wet branch (`crop-interventions.ts:93`) receives `field.soil.saturation` through `plantingSeedbedFactor` (`:69-76`), the `tooWet` roll gate (`crop-operations.ts:1134`), and drown-out's `saturation >= 0.99` branch (`agronomy.ts:1058`) all read the same static constant. The dynamic wetness signal (`waterMm` vs field capacity in `isTrafficable`, `soil.ts:448-456`) gates field access but is not wired into any compaction/stone/quality multiplier. [[lat.md/land-water#Drainage]]
- **No enabling decision support.** The agent cannot ask "will this pass compact my field and what will it cost?" — there is no projected-cost tool and no alert with an `enablingTool` that ties trafficability to a compaction debit.

## How to fix

- Compute a dynamic water-filled pore space at every gate — e.g. `min(1, waterMm / (saturation * 1000))` or the fraction already derived in `isTrafficable` — and pass that to `compactionUplift`, `plantingSeedbedFactor`, `downForceEstablishmentFactor`, and the roll/drown gates, instead of the static `saturation` constant.
- Add a clamped `compactionYieldFactor` to the `physicalQuality` product in `createAgronomySystem` (`agronomy.ts`, quality fold around `:1000-1022`) or to `yieldPotential`, so a compacted field actually settles lower yield; add a seeded integration test asserting a heavy wet pass lowers harvest NAV against a control.
- Add a projection/alert to `get_field_status` or `get_soil_report` that reports current dynamic wetness, the compaction uplift a planned pass would cause, and the estimated yield debit, with `enablingTool:'start_work_order'` and a tramline/`trafficLaneId` lever.

## Evidence

Source-verified: `engine/soil-grading.ts:93-116`; `engine/crop-completion.ts:671-705,728,773`; `engine/crop-operations.ts:1000-1014,1037,1077,1134`; `engine/soil.ts:89-132,177-203,345-395,448-456`; `engine/crop-interventions.ts:45-96`; `engine/agronomy.ts:1058`; `tests/unit/engine/soil-compaction.test.ts:8-33`; `runner/stewardship.ts:67`, `runner/conduct.ts:210,231`. Runtime probe unavailable (environment EIO), see folder README.
