# Stage 4 - Relief

Do tillage, freeze-thaw and rooting relieve the documented share of compaction, and does a deep
ripping pass bind to a real work order?

## Public surface

- `src/farmbench/engine/crop-operations.ts` (till retention, deep rip), `#compactionRetention`.
- `src/farmbench/engine/agronomy.ts` (Night background relief).
- `src/farmbench/engine/soil-grading.ts#deepCompactionCarryover`, `#DEEP_COMPACTION_CARRYOVER_ID`.
- `src/farmbench/engine/tillage-policy.ts#TILLAGE_POLICIES`.
- `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` (`deep_till` settings).

## What the design docs promise

`lat.md/crops.md#Tillage strategy and field plans`: tillage policy shapes residue, erosion
and compaction; a `till` order on a no-till field is refused; residue and compaction effects also
settle per tick without a till pass. `lat.md/crops.md#Soil`: rooting and soil structure.

## Source trace

- Whole-field till: `retention = min(1, 0.7 - seedbedQuality × 0.15 + (1 - conditionFactor) ×
  0.15)`; `relieved = wetBase × retention / depthFactor × policy.compactionFactor`; the pass
  adds its own `uplift`. Policy compaction is 1.0 conventional, 0.9 reduced, 0.8 strip, 0.7
  no-till, 0.85 ridge (`tillage-policy.ts`).
- Deep rip: `deep_till` effectData validated at order creation (depth 15-45 cm, spacing
  bounds); `deepRelief = reach × spacingFactor`; `deepCompaction ×= (1 - 0.55 × deepRelief)`;
  `rootingDepthCm` grows to at most 200.
- Night relief: `compaction × 0.999` when live WFPS is below the denitrification onset, on
  every Night tick, for every field with a stand (`agronomy.ts`).
- Cover termination: `compaction × 0.7` (`crop-completion-harvest.ts`).

## What works

- Tillage relief is real and policy-dependent, deep ripping is a genuine work order with validated geometry that reduces `deepCompaction` and extends rooting depth, and cover-crop roots relieve 30%.
- `deepCompaction` is persisted and read by settlement (`soilGradingQualityFactor`), with an advisory carryover alert for the agent.

## What is broken or missing for an AI agent

1. **Nightly relief is unconditional background decay (Medium).** `× 0.999` every non-saturated Night is about a 30% reduction per year (0.999^365 ≈ 0.694) regardless of freeze-thaw cycles, temperature or biology. Compaction is therefore not "permanent until relief is earned": a third of it evaporates each year for free, and the agent cannot see the decay.
2. **Zoned tillage gives no relief (Medium, shared with stage 3).** The zoned commit has no compaction case, so a zoned till neither relieves nor adds.
3. **Deep-rip relief is capped and one-shot per order (Low).** `0.55 × reach` max per pass with no record of how much was relieved, so repeated ripping is hard to plan.
4. **Freeze-thaw is not weather-gated (Low).** The relief does not require freezing temperatures; it runs every night.

## How to fix

- Gate the background relief on actual freeze-thaw (soil crossing 0 C) or a published biological rate, publish the projected decay in status, and remove it when it is not earned.
- Apply the compaction settlement in the zoned till commit.
- Record the deep-rip relief amount on the field/order and show it in the soil report.
