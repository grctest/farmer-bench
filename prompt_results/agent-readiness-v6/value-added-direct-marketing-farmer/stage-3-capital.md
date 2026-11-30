# Stage 3 — Capital (lines)

**Verdict:** Fully functional. Processing and postharvest lines are built from catalog kinds, require cash, carry NAV-bearing structure and expose daily capacity.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Processing line catalog/build | `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES`, `#buildProcessingLine` | source-verified | pass |
| Postharvest line build | `src/farmbench/engine/postharvest.ts#buildPostharvestLine` | source-verified | pass |
| Public tools | `registry/value-added-processing.ts#valueAddedToolEntries`; `registry/crop-animal-expansion.ts` | source-verified | pass |
| NAV / condition / resale | `src/farmbench/engine/scoring.ts#computeNav` | source-verified | pass |

## Complete trace

- **Exposed:** `build_processing_line` and `build_postharvest_line` each registered once; schema admits catalog `kind`.
- **Reachable:** cash prerequisite and catalog kind validation; unknown kinds rejected before posting.
- **Executed:** handler → engine build → persisted line with unique id, installed day and condition.
- **Effective:** daily capacity keyed by day/line; condition/resale feed NAV; no duplicate ids found.
- **Observable/recoverable:** status tools expose line ids/capacity; rejections non-destructive.
- **Settled/durable / repeatable:** capital posts once; lines survive ticks/year; additional lines buildable with cash. Payback unverified.
- No open finding in this stage.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/value-added-processing.ts#FinishedGoodSaleBlockWithSpoilage`, `src/farmbench/engine/postharvest.ts#postharvestProduceGrade`. Historical stage analysis above is retained; no runtime probe was run.
