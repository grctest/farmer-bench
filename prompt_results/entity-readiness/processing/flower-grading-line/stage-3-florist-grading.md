# Stage 3 — Grading into florist a/b/c/cull (`flower_grading_line`)

Verdict: **partially functional** — a state-derived grader exists but no line calls it. Evidence class: **source-verified**.

## Evidence matrix

| Gate | Evidence | Source symbol |
|---|---|---|
| Deterministic grade | `flowerHarvestGrade` maps persisted stress (quality, infection, hail, frost, water stress, delay) to `florist_a ≥88 / b ≥72 / c ≥50 / cull` | `engine/flower-quality.ts:53–65` |
| Snapshot | `evaluateFlowerQuality` stamps grade, turgor, stem length, bloom count, damage and vase life from state | `flower-quality.ts:71–116` |
| Live caller | Harvest quality overlay calls `evaluateFlowerQuality`; decay calls `advanceFlowerQuality` | `engine/crop-quality.ts:761`, `:1040` |
| Canonical haircuts | `florist_a:0, b:0.08, c:0.22, cull:0.65` | `engine/grade-discounts.ts:61–64` |
| Pass-through | `processValueAddedBatch` copies `source.grade` onto a flower output lot; `processHarvestLot` uses `lot.grade ?? storageQuality.flowerQuality.grade ?? 'florist_c'` | `value-added-processing.ts:762–770`; `postharvest.ts:494–496` |
| No line grader | `PROCESSING_LINES` has no grade stage and `finishedGoodPriceCentsPerKg` ignores lot grade | `value-added-processing.ts:44–185, 195–203` |

## Complete trace

- **Tool/schema**: no grade argument is accepted by either processing tool; caller grade keys are echoed as ignored (`tools/registry/value-added-processing.ts:70–75`).
- **Reachability**: grade is carried on inventory lots from harvest (`crop-quality.ts` live caller) and preserved through adjacent lines.
- **Execution**: the grader is a pure function called at harvest; no grading step runs at a flower line.
- **Scheduler/Night**: nightly downgrade through `advanceFlowerQuality` is live (`crop-quality.ts:1040`).
- **Persisted state/invariants**: `FlowerQualityState` on lots; `isFlowerGrade` validated in `crop-completion.ts:1333` and `invariants-sensing-marketing-water.ts:629`.
- **Observation**: `get_value_added_status.finishedLots[].flowerGrade`, `vaseLifeDaysRemaining`, `turgorPct`, `damagePct` disclose the persisted grade.
- **Ledger/NAV**: no grade-specific posting.
- **Exact fix**: in `engine/value-added-processing.ts#processValueAddedBatch`, when `kind === 'flower_grading_line'`, derive the output grade by calling `engine/flower-quality.ts#flowerHarvestGrade` on the source lot's persisted `FlowerQualityState` (never on caller input) and persist it on the output lot.
- **Positive regression**: a high-quality bunch yields `florist_a`, a damaged bunch yields `florist_c`/`cull`, both persisted.
- **Negative regression**: a caller-supplied `grade:'florist_a'` on a cull bunch is ignored and the lot retains `cull`.
