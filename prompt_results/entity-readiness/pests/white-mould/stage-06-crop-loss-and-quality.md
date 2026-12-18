# Stage 6 — Crop loss and quality

**Verdict: Partially functional.** A severe white-mould outbreak lowers the soybean
lot's `valueCentsPerUnit`, can set grade `US No. 2`, and the haircut reaches NAV and
every sale outlet. However, the treatment-relief term that determines *how much* loss
survives is the hard-coded 0.3 pressure cut, not the published 0.55 efficacy, and the
lot's stamped `pestEconomics` does not equal realized value (WM-01).

| Gate | Result | Basis (source-verified) |
|------|--------|-------------------------|
| E | pass | `diseaseSeverityYieldFactor`, `pestSettlementEconomics` exported and reachable. |
| R | pass | Harvest completion reaches them with persisted pressure and profile id. |
| X | pass | `applyHarvestCompletion` folds factors and mints one lot via `harvestToInventory`. |
| F | partial | Loss is real and grade-visible; efficacy term diverges from profile (WM-01). |
| O | pass | `harvestReport.infectionPressure`, `diseasePressure`, grade on lot/observation. |
| S | pass | Lot `valueCents` counted once in NAV; sale paths use booked value. |
| P | not re-probed | No fixed-seed treated-vs-untreated comparison run. |

## Evidence matrix

| Layer | Exact source symbol | Evidence class | Note |
|-------|---------------------|----------------|------|
| Loss helper | `yield.ts#diseaseSeverityYieldFactor` 457–468 | source-verified | `max(0, 1 − pressure × min(1,maxLoss))`. |
| Soybean branch | `crop-completion-harvest.ts` 1189–1213 | source-verified | Pressure from stand; profile from `settledPestProfileId` or stage; 0.22 loss. |
| Grade | `crop-completion-harvest.ts` 1213, 1302–1306, 1446–1464 | source-verified | `diseaseGrade='US No. 2'` when factor < 0.92; worst-of across grades. |
| Value fold | `crop-completion-harvest.ts` 1367–1379, 1465–1469 | source-verified | `diseaseFactor` → `settledValueFactor` → `valueCentsPerUnit`. |
| Persisted stamp | `crop-completion-harvest.ts` 1561–1563, 1580 | source-verified | `infectionPressure` and `pestEconomics` on lot. |
| Sale outlet | `market-sale-paths.ts#settledLotPriceCents` 476+, `#qualityAdjustedPriceCents` 397+ | source-verified | Payable is min(booked value, quote); caller price keys ignored. |
| NAV | `scoring.ts` 771–773, `#scoreFarmRun` 1291 | source-verified | `inventory += lot.valueCents`. |

## Complete trace

- **Reachable/executed:** `applyHarvestCompletion` runs on a `harvest_crop` work-order
  completion. With `stand.infectionPressure > 0`, the corn/soy branch (1189–1213)
  calls `profileForCropState` with `persistedProfileId` so the Night-stamped
  `white_mould` wins over the `mature`-stage exclusion; `diseaseFactor =
  diseaseSeverityYieldFactor(pressure, 0.22)`.
- **Effective:** at pressure 0.6 (wet flowering, no inoculum, full GDD) the untreated
  disease factor is `1 − 0.6×0.22 = 0.868` (≈13.2% value loss) and grade `US No. 2`
  (factor < 0.92). A recent fungicide makes persisted pressure `0.6×0.3 = 0.18`,
  factor `1 − 0.18×0.22 = 0.9604` (≈4.0% loss) — a ~70% relief, versus the 55% that
  `pestLossBand` reports in the lot's `pestEconomics`. This is WM-01.
- **Every outlet:** the lot's reduced `valueCentsPerUnit` is the cost basis used by
  `market-sale-paths.ts#settledLotPriceCents` (min with realized quote), so spot,
  elevator, direct and contract outlets cannot restore the haircut via a caller label.
- **Settled/durable:** `pestValueFactor` is deliberately `1` for disease profiles
  (1358–1366) to avoid double-counting with `diseaseFactor`, so the loss lands once.
  `scoring.ts` adds `lot.valueCents` to inventory NAV (771–773). `runTick` validates
  after every tick (`tick.ts:109–118`).

## Findings

- **WM-01 (High):** sprayed relief uses 0.3 rather than the profile's 0.55; stamp vs
  realized value disagree. Fix/regressions in [findings-and-fixes.md](findings-and-fixes.md).
- **WM-05 (Medium):** the dedicated sclerotinia grade path is dry-bean/sunflower only
  (stage 4); soybean relies on the generic disease branch.

## Resolved since prior audit

The prior "harvest settlement applies the profile loss; grade reaches every sale
outlet" claim is confirmed for the *loss* and *grade*, with the efficacy caveat WM-01.
The prior note that `pestSettledValueFactor` is the disease settlement authority is
corrected: it is used for weed/insect profiles; diseases use `diseaseSeverityYieldFactor`.

**Evidence class:** **source-verified**; illustrative arithmetic is source-derived,
not a runtime observation.
