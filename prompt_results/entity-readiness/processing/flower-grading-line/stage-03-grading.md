# Stage 3 - Grading into florist a/b/c/cull

**Prompt claim.** Verify a grade function reads persisted stem quality (length, bloom openness, damage, pollination) and deterministically assigns `florist_a`, `florist_b`, `florist_c` or `cull`, with a/b/c strictly ordered and cull unsellable as a premium grade. Check grade is persisted on the output lot and that no caller label can override it - a grader that trusts a caller-supplied grade is a Critical finding.

**Stage verdict: Partial - grading exists, but not at the line.**

## Evidence matrix

| Requirement | Evidence | Class | Result |
|---|---|---|---|
| Florist ladder exists | `FLOWER_GRADES = ['florist_a','florist_b','florist_c','cull']` (`flower-contract.ts:33-39`) | source-verified | PASS |
| Deterministic grade function from persisted condition | `flower-quality.ts#flowerHarvestGrade` (`:56-79`): stress = quality x 100 - disease - hail - frost - water stress - delay x 4 - heat; >= 88 a, >= 72 b, >= 50 c, else cull | source-verified | PASS |
| Reads stem quality | `evaluateFlowerQuality` derives stem length, bloom count, vase days, damage, turgor from the harvest inputs (`:82-128`); grade is snapshotted into `storageQuality.flowerQuality` | source-verified | PASS |
| Strictly ordered a/b/c | thresholds 88/72/50 are monotone | source-verified | PASS |
| Cull is not a premium grade | `cull` discount 0.65 (`grade-discounts.ts:73`); premium channels reject cull unless `accepted_grades` includes it (`direct-channels.ts#channelAcceptsGrade` `:63-73`) | source-verified | PASS |
| The bench itself assigns a/b/c | `postharvest.ts:583-586`: `grade: flowerLot ? (lot.grade ?? lot.storageQuality?.flowerQuality?.grade ?? 'florist_c') : postharvestProduceGrade(...)` | source-verified | **FAIL - FG-02** |
| The line's own grade is applied | `POSTHARVEST_LINES.flower_grading.grade = 'florist_a'` (`:100`) is never used for flower lots | source-verified | **FAIL - FG-02** |
| Cull refused at intake | no cull check in `processHarvestLot` (`:483-520`) | source-verified | **ABSENT - FG-02** |
| Grade persisted on the output lot | `grade` copied to the graded lot (`:583-587`) | source-verified | PASS |
| No caller label can override | no grade argument is read anywhere in the handler | source-verified | PASS |
| Packing cannot upgrade cull to a | grade is preserved, not recomputed (`:583-586`) | source-verified | PASS |

## Trace

Grading happens at harvest: `evaluateFlowerQuality` builds an immutable snapshot from the crop's cumulative quality, disease, hail, frost, water stress and delay, and `flowerHarvestGrade` maps it onto the four-grade ladder; the snapshot is persisted in `storageQuality.flowerQuality` and the lot may carry the same label in `grade`. `persistedFlowerSaleGrade` is the single reader (stamped grade, then snapshot, else cull). The `flower_grading` bench copies that grade to its output and adds a 15% value premium; it never sorts, never applies its own `florist_a`, and accepts a cull (labour is spent, the output stays cull and is barred from premium outlets). This is not a caller-forgery bug - the persisted truth is respected - but the advertised "grading" step is not implemented at the line.

## Findings

- FG-02 (High): the flower grading bench does not grade; it preserves the source grade, ignores its own profile grade and accepts cull.
