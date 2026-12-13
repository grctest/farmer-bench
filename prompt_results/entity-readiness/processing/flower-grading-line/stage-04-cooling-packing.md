# Stage 4 - Cooling and packing quality preservation

**Prompt claim.** Verify the cool and pack steps use persisted temperature/RH and packaging state, that a correct cool/pack run preserves or improves shelf life, and that a warm or skipped cool step degrades grade through a live nightly caller. Check the line does not silently improve a cull to grade a by packing, and that packaging/consumable costs are posted from source truth.

**Stage verdict: Partial.**

## Evidence matrix

| Requirement | Evidence | Class | Result |
|---|---|---|---|
| A cooling capability exists | `infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS = 400,000` (`:370`), built as a structure with holding temperature/RH (`:372-386`), `build_structure` path (`:586-630`) | source-verified | PASS |
| Cooling is a step of the grading line | the bench has no temperature/RH input and no cooling stage (`postharvest.ts:427-663`) | source-verified | **ABSENT - FG-05** |
| Sale requires a serviceable cooler | `flowerCoolingGate` (`infrastructure-assets.ts:435-481`) called at `sell_direct` for flower lots (`market-channels.ts:790-800`) and by `hold_flowers` (`storage.ts:1750-1800`) | source-verified | PASS |
| Persisted temperature/RH used | Night decay reads the linked cooler's `holdingTempC`/`holdingRhPct` and holding mode (`crop-quality.ts:1259-1290`); `hold_flowers` writes cooler-derived setpoints | source-verified | PASS |
| Warm/skipped cooling degrades grade through a live caller | `advanceFlowerQuality` (`flower-quality.ts:153-207`) at Night via `advanceStoredCropQuality` (`agronomy.ts:2148-2155`); `holdingMode` and `spoilageFactor` in `crop-quality.ts:1259-1290` | source-verified | PASS |
| Packing state exists for the bench | no packaging concept for graded lots; `packaged` exists only on `process_value_added_batch` (`tools/registry/value-added-processing.ts:131`) | source-verified | **ABSENT - FG-05** |
| Packing cannot upgrade cull to a | grade preserved (`postharvest.ts:583-586`) | source-verified | PASS |
| Packaging/consumable costs posted | value-added packaging: 3c/kg, posted in the batch ledger (`value-added-processing.ts:854-856`, `:915-934`); bench has none | source-verified | PARTIAL |

## Trace

Cooling is real infrastructure, not a line step: the agent builds a flower cooler (400,000c), the cooler holds lots via `manage_storage action=hold_flowers`, and Night decay uses the cooler's persisted setpoints to slow quality loss. The sale path refuses a flower lot when no serviceable cooler exists. Packing is only modelled on the value-added processor: `packaged: true` adds 3c/kg of packaging cost and a 7-day shelf-life bonus, and the schema admits the argument (`input-schema-fallbacks.ts:249`). The grading bench neither cools nor packs, so the "cool and pack preserve grade" stage is split across three unrelated seams and the line itself does neither.

## Findings

- FG-05 (Medium): cooling/packing are not steps of the line; the bench has no packaging state or packaging cost.
