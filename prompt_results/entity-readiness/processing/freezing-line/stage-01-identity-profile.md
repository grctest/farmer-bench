# Stage 1 - Identity and line profile

**Prompt claim.** The line is `freezing` (Freezing, 5,600,000c capital, 300 kg/day, 0.97 yield, 180-day shelf life, 1,500c/kg). Verify `PROCESSING_LINES`/`POSTHARVEST_LINES` load `freezing`, `MAX_PROCESSING_LINES = 6` bounds records, and `get_value_added_status` exposes the profile from state.

**Stage verdict: Present.**

## Evidence matrix

| Requirement | Evidence | Class | Result |
|---|---|---|---|
| `freezing` is a published processing line | `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES` (`value-added-processing.ts:106-128`) | source-verified | PASS - capital 5,600,000, capacity 300, labour 6, energy 480, yield 0.97, shelf life 180, register 1,500 |
| Input family | `inputProductId: 'produce'` with eight aliases (`:115-126`), mapped by `rawInputProductId` (`:247-256`) | source-verified | PASS |
| Closed vocabulary | `#isProcessingLineId` (`:473-475`) | source-verified | PASS |
| `POSTHARVEST_LINES` loads `freezing` | `postharvest.ts:45-102` | source-verified | NOT APPLICABLE - value-added line, not post-harvest |
| Six-line cap | `#MAX_PROCESSING_LINES` (`:289`), enforced `:660-662` | source-verified | PASS |
| Batch cap 24 | `#MAX_PROCESSING_BATCHES` (`:292`), enforced `:800-802` | source-verified | PASS |
| One registry entry per tool | `tools/registry/value-added-processing.ts:85-316` | source-verified | PASS |
| Provider-visible, not placeholder | `registry.ts:1031-1035` | source-verified | PASS |
| Correct phase/domain | `field_work` M/A/E; `markets` M/A/E | source-verified | PASS |
| Status exposes the profile | `get_value_added_status` (`tools/registry/value-added-processing.ts:200-295`) | source-verified | PASS |

## Trace

`PROCESSING_LINES.freezing` is a compile-time constant; `finishedGoodPriceCentsPerKg('processed_freezing')` returns 1,500 (`:207-215`). The status tool is phase `*`, read-only and argument-free, reading the persisted seam and clock. No `available(state)` predicate exists on the entries, so only phase gates availability.

## Findings

- FZ-04 (grade `frozen` missing from the discount table; stage 5).
- FZ-11 (status readout gaps; stage 7).
