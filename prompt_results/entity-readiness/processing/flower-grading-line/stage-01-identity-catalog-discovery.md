# Stage 1 — Identity, catalog and discovery

## Question

Does `PROCESSING_LINES` publish a bounded, priced, NAV-bearing `flower_grading_line`
("Flower bunch grading / cooling / packing line") with stages grade → cool → pack
(and optional bouquet), a bunch capacity and a per-batch cost, exposed exactly once?

## Evidence matrix

| Gate | Tool / source symbol | Evidence class | Result |
|---|---|---|---|
| Intended line id | `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES` | source-verified | **absent** — zero occurrences of `flower_grading_line` in `src/`; kinds are `cheese, butter, canning, freezing, curing, bouquet, wreath, dried_flowers` |
| Line builder | `#buildProcessingLine` (`:785`) | source-verified | generic; works for any published kind, one line per kind (`ALREADY_INSTALLED`), `MAX_PROCESSING_LINES = 6`, `INSUFFICIENT_FUNDS` before ledger, posts `structures`/`cash` and a `kg/day` structure |
| Stage model | `PROCESSING_LINES` profile shape | source-verified | no `stages` field / no grade→cool→pack pipeline; only a single `inputProductId` + `yieldRatio` |
| Capacity unit | `#buildProcessingLine` structure (`capacityUnit: 'kg/day'`) | source-verified | kg/day for every line; no bunch-denominated capacity |
| Flower bench identity | `src/farmbench/engine/postharvest.ts#POSTHARVEST_LINES.flower_grading` (`:88`) | source-verified | present: `Florist grading bench`, 350,000¢, 300 kg/day, 12 min/kg, 2¢/kg, +15%, trim 0, `grade: 'florist_a'` |
| Bench build / route | `#buildPostharvestLine` (`:328`) / `#processHarvestLot` (`:508`) | source-verified | buildable via `build_postharvest_line` (`tools/registry/crop-animal-expansion.ts:79`); routes only if `line.kind === 'flower_grading' && flowerLot` |
| Tool exposure | `build_processing_line` (`tools/registry/value-added-processing.ts:94`, order 144.2) | source-verified | single registration, `domain: field_work`, `phase: 'M/A/E'`; exposes value-added kinds only |
| Postharvest tool exposure | `build_postharvest_line` (`tools/registry/crop-animal-expansion.ts:79`) | source-verified | single registration; `isPostharvestLineId` includes `flower_grading` |
| Availability | `src/farmbench/tools/registry.ts#availableToolsForState` | source-verified | no predicate; always offered in M/A/E; an unowned `lineId` returns `UNKNOWN_ID` |

## Trace

- Enabling tool for building the bench: `build_postharvest_line` (`kind: 'flower_grading'`,
  accepts `lineKind`/`kind`) → `buildPostharvestLine` posts 350,000¢
  `equipment` debit / `cash` credit and appends a `POST-<year>-<n>` structure.
- There is **no** `flower_grading_line` value-added line, so the intended single
  "grade → cool → pack" line does not exist; the closest reality is three seams:
  the post-harvest bench, the `flower_cooler` structure (`FLOWER_COOLER_CAPITAL_CENTS = 400,000`
  in `infrastructure-assets.ts:397`) and the `bouquet` value-added line.

## Status

- **Outcome: not functional** for the intended `flower_grading_line`; the substitute
  bench is only partially functional.
- **Critical finding FG-01** — exact fix in
  `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES` and `#buildProcessingLine`.
- Evidence class: `source-verified` only; runtime unprobed.

