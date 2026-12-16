# Findings and fixes: flower grading line

Evidence: source-verified. No runtime probe.

## F-01 (High) The intended `flower_grading_line` value-added line does not exist

- Where: `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES` (`:56-205`) has no flower grading entry; the capability is `src/farmbench/engine/postharvest.ts#POSTHARVEST_LINES.flower_grading` (`:91-105`), built by `build_postharvest_line` (`:367`).
- Why it matters: the prompt's intended entity ("Flower bunch grading / cooling / packing line", stages grade → cool → pack → optional bouquet, capacity in bunches) is not what exists. A postharvest bench grades, but does not cool or pack, and works in kg via net weight.
- Fix: add `flower_grading_line` to `PROCESSING_LINES` (bunch capacity, per-batch cost, grade → cool → pack stages), or amend the design contract to declare the postharvest bench as the flower grading authority and document the missing cool/pack.
- Positive regression: a bunch lot can be graded, cooled and packed through one line with a persisted batch.
- Negative regression: a non-flower lot is refused and no batch is minted.

## F-02 (Medium) Cooling and packing live outside the grading bench

- Where: `postharvest.ts:500-732` (no cool/pack step); cooling is `hold_flowers` plus the cooler gates (`lat.md/flowers.md#Cooler capacity and enterprise budget`).
- Why it matters: the agent must chain bench → cooler hold → sale manually; a warm lot decays even after grading.
- Fix: either add a cool/pack stage to the line or publish the required chain and its enabling tools in the status readout.
- Positive regression: a graded lot held in a serviceable cooler keeps its grade.
- Negative regression: a warm lot decays through `advanceFlowerQuality`.

## F-03 (Medium) Bouquet assembly is a separate line, not an option of grading

- Where: `value-added-processing.ts:157-169` (`bouquet`), `:739`, `:887`.
- Why it matters: the prompt expects an optional bouquet step inside grading; the source requires a second build and a second batch.
- Fix: document the two-line chain, or accept a `bouquet` flag on the grading batch that consumes graded bunches.
- Positive regression: one batch can grade and bouquet when the flag is set.
- Negative regression: bouquet without input bunches is refused.

## F-04 (Medium) Value premium booked to income at processing

- Where: `postharvest.ts:617-697`.
- Why it matters: the premium raises income and NAV before any sale; a later spoilage write-down reverses only 60%.
- Fix: capitalise the premium in the graded lot and recognise income at sale.
- Positive regression: income is zero until the lot sells.
- Negative regression: spoilage reverses the full premium.

## F-05 (Low) Ambiguous `UNKNOWN_ID`

- Where: `postharvest.ts:506-515`.
- Fix: split into `UNKNOWN_LINE`/`UNKNOWN_LOT`.
- Positive regression: a bad lot id names the lot.
- Negative regression: a bad line id names the line.
