# Stage 6 — Bunch grading and cooling — cut-flower farmer

Verdict: **Partially functional**. Evidence: **source-verified**; runtime behavior **not runtime-probed**. Audit control: seed 1 (not executed), ruleset `standard`, opening scenario `standard`, horizon 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Exposed | `build_postharvest_line`, `process_harvest_lot` | `engine/postharvest.ts#buildPostharvestLine`, `#processHarvestLot`, `tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` | generic lines/lots; flower lots carry grade at harvest | source-verified |
| Effective | flower grade | `engine/flower-contract.ts#FLOWER_GRADES`, `engine/grade-discounts.ts#GRADE_DISCOUNTS`, `engine/flower-quality.ts#flowerHarvestGrade` | florist_a/b/c/cull with 0/0.08/0.22/0.65 haircuts | source-verified |
| Exposed | holding | `tools/registry/storage.ts#holdFlowers` (`hold_flowers`) | accepts only ornamental bunch lots; catalog defaults | source-verified |
| Effective | Night decay | `engine/flower-quality.ts#advanceFlowerQuality` | default 12C/70% RH, vase-life and damage downgrades | source-verified |
| Settled | line capital | `engine/value-added-processing.ts#PROCESSING_LINES` | bouquet/wreath/dried kinds; no dedicated flower cooler line | source-verified |

## Trace

- **Exposed / reachable:** postharvest tools are single-registered; `hold_flowers` rejects non-ornamental or non-bunch lots (`storage.ts:1057`).
- **Executed / effective:** grade is minted at harvest from stand health and cannot be regraded by caller label; Night decay is state-derived.
- **Settled / durable:** value lives on the lot; no flower-specific storage invariant (FF-04).
- **Repeatable:** holding/decay applies each Night; no runtime replay.

## Gaps

- FF-04 (Medium): no dedicated cooler asset / capacity / holding invariant.
- No flower-specific postharvest line or grade table beyond `FLOWER_GRADES` + generic `GRADE_DISCOUNTS` (adequate but minimal).

## Verdict rationale

Grading and shelf-life are live; the missing cooler asset/invariant and the unprobed runtime keep this below "fully functional".
