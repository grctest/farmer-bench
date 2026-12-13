# Stage 9 - Observation and enabling tool

**Prompt claim.** Verify `buildObservation` reports line capacity, current batch, grade counts, shelf life, holding conditions and the next enabling tool, and that downstream florist sale tools require or detect a graded/packed batch rather than accepting raw cut bunches. A line that can be built but never gates a sale is a High finding with an exact fix in `registry.ts#availableToolsForState` and `observe.ts#buildObservation`.

**Stage verdict: Partial - observation is good, but the line gates no sale.**

## Evidence matrix

| Requirement | Evidence | Class | Result |
|---|---|---|---|
| Capacity reported | `get_postharvest_status` -> `capacityRemainingKgByLine` (`crop-animal-expansion.ts:150-162`); `get_value_added_status` -> `capacityKgPerDay`/`usedTodayKg` (`tools/registry/value-added-processing.ts:212-219`) | source-verified | PASS |
| Current batch / batches | `get_value_added_status` -> `batches` with age, shelf life, spoilage share (`:180-199`); post-harvest has no batch list, only graded lots | source-verified | PARTIAL |
| Grade counts | not reported - neither status tool counts florist a/b/c/cull | source-verified | **ABSENT - FG-14** |
| Shelf life | graded lots (`crop-animal-expansion.ts:178-190`) and batches (`:183-196`) | source-verified | PASS |
| Holding conditions | cooler setpoints are on the structure and `hold_flowers` result, not in the grading status | source-verified | **ABSENT - FG-14** |
| Next enabling tool | graded lots name disposal or `sell_direct` (`:188-195`); spoiled batches name disposal (`tools/registry/value-added-processing.ts:270-275`); idle/healthy lots do not | source-verified | PARTIAL |
| `buildObservation` includes the seams | `observe.ts:3954-3957` (`valueAdded`), flower slices (`observe-views-slices.ts:215`), alerts (`observe-alerts.ts:2114-2265`) | source-verified | PASS |
| Florist sale requires a graded/packed batch | `sell_direct` accepts a raw flower lot if a serviceable cooler exists (`market-channels.ts:790-800`); no graded/packed check | source-verified | **FAIL - FG-07** |
| Line availability gated in `registry.ts` | no `available(state)` predicate on the grading or bouquet tools (`availableToolsForState` phase-only for these entries) | source-verified | **FG-07 fix site** |

## Trace

Observation is assembled each tick from the persisted seams: post-harvest lines and graded lots, value-added lines/batches/finished lots, flower quality slices and the alert lists. Both status tools are phase `*` and read-only. What is missing is the gating direction: the sale of cut-flower bunches only checks for a cooler, never that the bunches were graded or packed by the line, so an agent can skip the 350,000c bench entirely. The observation also does not summarise the grade distribution or the cooler's holding conditions, which are the two facts an agent needs to decide whether to grade, hold or sell.

## Findings

- FG-07 (Medium): the grading line gates no downstream sale; raw cooled bunches are accepted.
- FG-14 (Low): status readouts omit grade counts and holding conditions.
