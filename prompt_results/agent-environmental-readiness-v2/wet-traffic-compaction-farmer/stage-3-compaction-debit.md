# Stage 3 - Compaction debit

Do `compactionUplift` and the implement's stamped weight add persistent compaction on the wet
pass, rather than a notice that expires?

## Public surface

- `src/farmbench/engine/soil-grading.ts#compactionUplift`.
- `src/farmbench/engine/crop-operations.ts#compactionAfterPass`, `#machinePhysicsForOrder`;
  `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` (planting).
- State: `FarmState['fields'][n].compaction`, `.deepCompaction`, `.rootingDepthCm`.

## What the design docs promise

`lat.md/crops.md#Soil`: compaction is a tracked soil property. The prompt's verification list:
the tillage and planting handlers write compaction once and honour the stamped implement
weight.

## Source trace

- `compactionUplift` bounds implement weight at 20,000 kg, uses WFPS (falling back to static
  saturation), sets a wet base of 0.02 when wet, adds weight terms (0.12 wet / 0.04 dry) and
  tyre-pressure terms (0.08 wet / 0.02 dry), halves the result on confined traffic lanes, and
  caps at 0.25.
- `compactionAfterPass` adds a flat +0.15 to the prior compaction when WFPS > 0.85.
- Planting (`crop-completion.ts`) resolves the weight from the stamped implement configure,
  then the plant machine, then the catalog row, then the effect/fallback, and writes
  `compaction = min(1, wetBase + uplift)` into the field.
- Tillage (`crop-operations.ts`) computes the same pair, then applies a depth/condition/retention
  model: `compacted = min(1, wetBase × retention / depthFactor × policy + uplift)`.
- Stone pick and mulch add 0.05 (saturated) / 0.03 (frozen).
- The value is persisted on the field, survives year rollover, and is read by the yield grading
  factor, the growth quality product, the grid kernel and the harvest explain view.

## What works

- The debit is persistent state, not a notice: it is written once per pass, carried across years and consumed by several settlement readers.
- The stamped implement weight wins over caller geometry (resolved caveat).
- Confined traffic lanes halve the uplift, and tyre pressure is priced.
- Deep ripping writes a separate `deepCompaction` and extends `rootingDepthCm`.

## What is broken or missing for an AI agent

1. **Zoned tillage commits never write compaction (Medium).** `scheduler/zone-commit.ts#
   applyProportionalFieldEffect` handles residue/weed/phosphate/pH for `till` but has no
   compaction case, while a whole-field till does. On the default zoned opening layout a
   zoned till pass is compaction-free (no debit, no relief); planting still compacts because
   plant runs the whole-field completion hook.
2. **Static saturation on stone pick and mulch (Medium).** Those two handlers test
   `field.soil.saturation > 0.85` rather than live WFPS, so stored water below saturation does
   not count (the prompt's caveat, still true for these operations). Tillage and planting do
   use `dynamicWaterFilledPoreSpace`.
3. **Wet threshold mismatch (Medium, shared with stage 2).** The wet terms require WFPS > 0.85
   while trafficability refuses at 0.75.
4. **The uplift is not attributed to the order that caused it (Low).** The compaction write
   carries no notice or work-order stamp, so the agent cannot see which pass compacted the
   field beyond the current value.

## How to fix

- Add the compaction debit/relief to the zoned till commit (proportional to committed acres,
  using the same `compactionAfterPass` inputs).
- Pass live WFPS into the stone-pick and mulch handlers.
- Align the wet threshold with trafficability.
- Attach a `COMPACTION_ADDED` notice (delta, implement, wetness) to the pass.
