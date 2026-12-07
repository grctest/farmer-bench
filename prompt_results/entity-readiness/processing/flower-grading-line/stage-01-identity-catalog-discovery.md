# Stage 1 - Identity, catalog and discovery

The exact id `flower_grading_line` is absent from `PROCESSING_LINES`; the capability is exposed as `POSTHARVEST_LINES.flower_grading`, and flower value-added lines (`bouquet`, `wreath`, `dried_flowers`) exist separately.

## Evidence matrix

| Gate | Symbol | Evidence | Result |
|---|---|---|---|
| `PROCESSING_LINES.flower_grading_line` | absent | `src/farmbench/engine/value-added-processing.ts:55-196` | Fail |
| Equivalent postharvest line | `POSTHARVEST_LINES.flower_grading` | `src/farmbench/engine/postharvest.ts:90-100` | Partial |
| Flower value-added lines | `bouquet`, `wreath`, `dried_flowers` | `value-added-processing.ts:157-195` | Pass |
| Build tool | `build_postharvest_line` / `build_processing_line` | `src/farmbench/tools/registry/crop-animal-expansion.ts:72-100`; `tools/registry/value-added-processing.ts:74-95` | Pass |
| Florist grades | `FLOWER_GRADES` | `src/farmbench/engine/flower-contract.ts:34-36` | Pass |

## Trace

- `PROCESSING_LINES` keys are `cheese, butter, canning, freezing, curing, bouquet, wreath, dried_flowers` (`value-added-processing.ts:55-196`). An agent calling `build_processing_line kind=flower_grading_line` gets `UNKNOWN_PRODUCT` (`tools/registry/value-added-processing.ts:86-88`).
- `POSTHARVEST_LINES.flower_grading` is `capitalCents 350_000`, `capacityKgPerDay 300`, `labourMinutesPerKg 12`, `valuePremiumPct 15`, `trimLossPct 0`, `grade 'florist_a'` (`postharvest.ts:90-100`).

## Findings

- **FG-A (High):** the requested `flower_grading_line` is not a processing line; only a postharvest grading bench exists.

## Verdict

Partially functional: a grading capability exists under a different id/tool.
