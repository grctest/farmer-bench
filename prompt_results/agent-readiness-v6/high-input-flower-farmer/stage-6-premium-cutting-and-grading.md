# Stage 6 — Premium cutting and grading (source-verified)

Control: seed **1** recorded (not executed), ruleset **`standard`**, scenario **`standard`**, canonical `buildStartingState`, 365 days / 1460 ticks; runtime **not runtime-probed**.

Premium-grade cuts are minted into unique bunch lots with a grade ladder and shelf life; no stem-to-bunch conversion defect remains.

| Claim | Public tool / source symbol | Evidence class | Status |
|---|---|---|---|
| repeat cuts | `harvest_field`, `flowerStandHarvestReady`, `flowerCutCycleForYear` | source-verified | supported |
| premium grade ladder | `engine/flower-quality.ts#flowerHarvestGrade`, `grade-discounts.ts#GRADE_DISCOUNTS` | source-verified | supported |
| unique bunch lot id | `crop-completion.ts:1306` `FL-${order.id}`, unit `bunch` | source-verified | supported |
| postharvest line | `engine/postharvest.ts#buildPostharvestLine`, `processHarvestLot` | source-verified | supported |
| shelf life / one-time spoilage | `POSTHARVEST_GRADED_SHELF_LIFE_DAYS`, `advancePostharvestNight`, `lastFlowerDecayOrdinal` guard | source-verified | supported |
| per-cut labour + NAV | `crop-completion.ts:1359-1399` labour ledger; NAV inventory | source-verified | supported |

**Trace:** cut work order → gate → completion → graded `FL-` lot → optional line → Night decay → observation → NAV. Grade/price are state-derived; caller labels ignored.

**Verdict: supported (no open finding).** Economics not verifiable from source.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `CROP_POLLINATION`, `requiredHivesPerAcre`, `canonicalPollinationFactor`, `bloomSprayHiveRisk`, `contractBloomSpray`. Historical stage analysis above is retained.
