# Stage 1 - Identity and line profile

**Prompt claim.** The line is `curing` (Curing, 6,800,000c capital, 90 kg/day, 0.72 yield, 90-day shelf life, 3,000c/kg). Verify `PROCESSING_LINES`/`POSTHARVEST_LINES` load `curing`, `MAX_PROCESSING_LINES = 6` bounds records, and `get_value_added_status` exposes the profile from state.

**Stage verdict: Present.**

## Evidence matrix

| Requirement | Evidence | Class | Result |
|---|---|---|---|
| `curing` is a published processing line | `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES` (`value-added-processing.ts:129-152`) | source-verified | PASS - capital 6,800,000, capacity 90, labour 22, energy 540, yield 0.72, shelf life 90, register 3,000 |
| Input family | `inputProductId: 'meat'` with ten aliases (`:138-150`), mapped by `rawInputProductId` (`:247-256`) | source-verified | PASS |
| Closed vocabulary | `#isProcessingLineId` (`:473-475`) | source-verified | PASS |
| `POSTHARVEST_LINES` loads `curing` | `postharvest.ts:45-102` | source-verified | NOT APPLICABLE - value-added line, not post-harvest |
| Six-line cap | `#MAX_PROCESSING_LINES` (`:289`), enforced `:660-662` | source-verified | PASS |
| Batch cap 24 | `#MAX_PROCESSING_BATCHES` (`:292`), enforced `:800-802` | source-verified | PASS |
| One registry entry per tool | `tools/registry/value-added-processing.ts:85-316` | source-verified | PASS |
| Provider-visible, not placeholder | `registry.ts:1031-1035` | source-verified | PASS |
| Correct phase/domain | `field_work` M/A/E; `markets` M/A/E | source-verified | PASS |
| Status exposes the profile | `get_value_added_status` (`tools/registry/value-added-processing.ts:200-295`) | source-verified | PASS |

## Trace

`PROCESSING_LINES.curing` is a compile-time constant; `finishedGoodPriceCentsPerKg('processed_curing')` returns 3,000 (`:207-215`). The status tool is phase `*`, read-only and argument-free, reading the persisted seam and clock. Only phase gates availability (no `available(state)` predicate).

## Findings

- CU-03 (grade `cured` missing from the discount table; stage 5).
- CU-10 (status readout gaps; stage 7).
