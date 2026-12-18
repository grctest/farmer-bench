# Stage 7 — Nightly decay and shelf life

**Verdict: Pass (two parallel decay authorities, both live).** Evidence: **source-verified**.

## Complete trace

| Gate | Evidence | Exact symbol / location | Class |
|---|---|---|---|
| Flower-quality night caller | `advanceStoredCropQuality` (called from `agronomy.ts:2196`) decays ornamental lots once per day from persisted `storedYearIndex`/`storedDay`, `lastFlowerDecayOrdinal`, and cooler/lot holding setpoints. | `crop-quality.ts#advanceStoredCropQuality` (`:1264-1363`) | source-verified |
| Decay model | `advanceFlowerQuality` applies temperature/humidity penalties, downgrades at 35%/65% of initial vase life or 45%/25% damage, forces cull at zero vase life or 75% damage; no-cooler fallback 24 C / 55% RH. | `flower-quality.ts#advanceFlowerQuality` (`:153-209`) | source-verified |
| Dated graded-lot shelf life | `POSTHARVEST_GRADED_SHELF_LIFE_DAYS = 7`; `advancePostharvestNight` writes down expired graded lots once and stamps `gradedSpoiled`. | `postharvest.ts:199, #advancePostharvestNight` (`:739-794`) | source-verified |
| Value-added batch shelf life | `advanceProcessingNight` haircuts expired batches once by `SHELF_LIFE_SPOILAGE_SHARE = 0.6` and posts a cash-neutral `losses`/`inventory` write-down; deadline/expiry notices keyed by batch id. | `value-added-processing.ts:1196-1305`, `#recordNightNotice` (`:348`) | source-verified |
| Night wiring | `labor-system.ts#runNightDomainPasses` calls `advanceProcessingNight` (`:533`), `advanceFlowerEnterpriseNight` (`:534`), `advancePostharvestNight` (`:535`). | `labor-system.ts:519-549` | source-verified |
| Decay → price | Nightly decay rewrites `lot.grade`; sale grade read via `persistedFlowerSaleGrade`; `settledLotPriceCents` applies the haircut; expired lots blocked by `gradedLotSaleGate` / `finishedGoodSaleGate`. | `crop-quality.ts:1352`; `flower-quality.ts:235-250`; `market-channels.ts:1204` | source-verified |
| Recoverable | Expired lots disposed at posted cost via `dispose_expired_finished_good` (`disposeExpiredGradedLot` / `disposeExpiredFinishedGood`). | `tools/registry/value-added-processing.ts:306-325`; `postharvest.ts:798-869` | source-verified |

## Evidence matrix

| Required property | Present? | Source |
|---|---|---|
| `advanceProcessingNight` / `advanceStoredCropQuality` advance shelf life from persisted holding conditions | Yes | both night helpers |
| Cool packed lot holds grade; warm lot slides to cull | Yes (model) | `advanceFlowerQuality` |
| Decay flows into sale price | Yes (grade rewrite) | `crop-quality.ts:1352` + sale paths |
| Single-writer / no double write-down | Yes (`spoiled` / `gradedSpoiled` stamps) | both night helpers |

**Caveat:** the decay authorities are the bench/value-added seams, not a stage-owned `flower_grading_line` stage (FG-01). Runtime not re-probed.
