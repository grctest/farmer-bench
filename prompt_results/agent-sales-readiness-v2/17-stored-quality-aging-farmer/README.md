# Audit 17 — The stored-quality-aging farmer

Persona: a 365-day storage-aware grain agent that watches stored quality degrade, chooses when to dry or sell, and verifies aging/reconditioning change realized price. Scope: storage-to-price transmission only.

**Re-run verdict (current source): nightly aging and drying recovery are LIVE and reach settlement through the persisted lot grade.** Three nightly grade writers exist but have complementary skip rules; none stamps which writer acted, and observation shows grade but not stored-day count or a projected post-dry price.

Design baseline: `lat.md/crops.md#Crop quality and rotation memory`, `lat.md/season-workflows.md`, `lat.md/enterprise-economics.md`, all non-test `lat.md/*.md` docs and `README.md`.

## Stage index
- [Stage 1 — Orientation](stage-1-orientation.md) · [Stage 2 — Nightly aging](stage-2-nightly-aging.md) · [Stage 3 — Grade after days](stage-3-grade-after-days.md) · [Stage 4 — Drying recovery](stage-4-drying-recovery.md)
- [Stage 5 — Tool exposure](stage-5-tool-exposure.md) · [Stage 6 — Settlement coupling](stage-6-settlement-coupling.md) · [Stage 7 — Timing payoff](stage-7-timing-payoff.md) · [Stage 8 — Settlement and evidence](stage-8-settlement-and-evidence.md)
- [Findings and fixes](findings-and-fixes.md)

## Top findings (current)
| ID | Severity | Summary | Evidence |
|---|---|---|---|
| F17-01 | Medium | Three nightly grade writers, no consolidated `lastGradeWriter` receipt. | source-verified |
| F17-02 | Medium | Observation shows grade but no `daysInStorage` / projected post-dry price. | source-verified |
| F17-03 | Low | `grainGradeAfterDrying` only upgrades `high moisture`; aged grades are not reversed. | source-verified |
| F17-04 | Low | Drying is inside `store_grain`, not a standalone tool. | source-verified |

## Now-fixed / verified-live since the prior audit
- **`advanceStoredCropQuality` is wired nightly** (`crop-quality.ts:1005`, called `agronomy.ts:1599`) — not a dead helper. [source-verified]
- **`grainGradeAfterStorageDays` reaches settlement** through `market-system.ts:129` and the persisted `lot.grade` → `effectiveGradeForLot` → graded price. [source-verified]
- **Prior F17-03 wording corrected:** the live regrade helper is `grainGradeAfterStorageDays` (`crop-quality.ts:1863`); `settlementGradeAfterStorage` is in `elevator.ts:1065` and `grainGradeAfterAging` in `markets.ts:968` (not `market-system.ts` as previously cited). [source-verified]

## Evidence boundary
S = source-verified, R = runtime-probed, A = committed-artifact. No fresh 365-day `--seed 1` dispatcher probe; the published reference year uses seed 3.
