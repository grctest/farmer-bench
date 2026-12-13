# Stage 1 - Identity and line profile

**Prompt claim.** The line is `canning` (Canning, 3,200,000c capital, 240 kg/day, 0.9 yield, 365-day shelf life, 1,200c/kg). Verify `PROCESSING_LINES`/`POSTHARVEST_LINES` load `canning`, `MAX_PROCESSING_LINES = 6` bounds records, and `get_value_added_status` exposes the profile from state.

**Stage verdict: Present.**

## Evidence matrix

| Requirement | Evidence | Class | Result |
|---|---|---|---|
| `canning` is a published processing line | `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES` (`value-added-processing.ts:83-105`) | source-verified | PASS - capital 3,200,000, capacity 240, labour 14, energy 310, yield 0.9, shelf life 365, register 1,200 |
| Input family | `inputProductId: 'produce'` with eight aliases (`:92-103`), mapped by `rawInputProductId` (`:247-256`) | source-verified | PASS - potato, tomato, carrot, onion, cabbage, lettuce, pumpkin, sugar_beet all resolve to `produce` |
| Closed vocabulary | `#isProcessingLineId` (`:473-475`) | source-verified | PASS |
| `POSTHARVEST_LINES` loads `canning` | `postharvest.ts:45-102` | source-verified | NOT APPLICABLE - canning is a value-added line, not a post-harvest line |
| Six-line cap | `#MAX_PROCESSING_LINES` (`:289`), enforced `:660-662` | source-verified | PASS |
| Batch cap 24 | `#MAX_PROCESSING_BATCHES` (`:292`), enforced `:800-802` | source-verified | PASS |
| One registry entry per tool | `tools/registry/value-added-processing.ts:85-316` | source-verified | PASS - four entries, no shadow registration |
| Provider-visible, not placeholder | `registry.ts:1031-1035` | source-verified | PASS |
| Correct phase/domain | `field_work` M/A/E; `markets` M/A/E | source-verified | PASS |
| Status exposes the profile | `get_value_added_status` returns `profiles` + per-line state (`tools/registry/value-added-processing.ts:200-295`) | source-verified | PASS |

## Trace

`PROCESSING_LINES.canning` is a compile-time constant; `finishedGoodPriceCentsPerKg('processed_canning')` returns 1,200 (`:207-215`). The status tool is phase `*`, read-only and argument-free; it reads the persisted seam and the clock. No entry has an `available(state)` predicate, so only phase gates availability.

## Findings

- CN-04 (grade `preserved` missing from the discount table; stage 5).
- CN-11 (status readout gaps; stage 7).
