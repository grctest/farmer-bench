# Stage 8 — Harvest timing: right, too early, too late

Verdict: **Partially functional (source-verified).** Maturity and frost are enforced; the Oct 1–20 catalog window is advisory only for pumpkin (M-01).

## Evidence matrix

| Gate | Result | Evidence (source-verified) |
|---|---|---|
| Exposed | PASS | `harvest_field` (whole-field and zoned), `get_field_status` harvest window and frost-escape outlook |
| Reachable | PASS | requires mature stand + trafficable field + hand-harvest crew |
| Executed | PASS | `registry-work-order-harvest.ts` → `applyHarvestCompletion`; `crop-completion-harvest.ts` |
| Effective | PARTIAL | too early: maturity gate throws before a lot exists; too late: `pumpkinFrostInjuryPct`/grade ceiling, `pumpkinFrostGradeCeiling`, standing loss and frost-gated harvest; **no boundary enforcement of Oct 1–20** |
| Observable | PASS | harvest window, frost forecast, `frostRisk`/`frostOverride`, frost-injury alert; `outsideCatalogWindowWarning` reported |
| Settled | PASS | lot grade/value/quantity persist; refused harvest rolls back |
| Repeatable | PASS | window recurs each year |

## Complete trace

- Harvest window: `harvest-gates.ts#harvestWindowBlock` reads `crop.harvest` (`date_range`, Oct 1–20). **M-01:** the guard returns `null` for any crop that is not `dry_bean`/`sugar_beet` with `year_offset < 1` (`harvest-gates.ts:69-76`), so pumpkin (`year_offset: 0`) is never blocked by the dated window. `outsideCatalogWindowWarning` emits an advisory `outside_catalog_window` string only. The other late-harvest costs remain: `pumpkinFrostInjuryPct` counts sub-−1 °C nights over the prior 14 days and grades/values the lot; `pumpkinFrostGradeCeiling`; `frostHarvestGate` requires an override for a freezing forecast.
- Maturity: the completion handler throws when `rawStand.stage !== 'mature'`, so an early cut cannot mint a lot.
- Frost: `weather.ts#FROST_CROP_HARDINESS_C.pumpkin = 2`, `evaluateCropKillGates` can kill the stand; `frostPlantingGate` for planting, `frostHarvestGate` for harvest.
- Moisture: for produce, `isProduceHarvest` skips `moistureCoupledHarvestLossPct` and `shatterLossFactor` (`crop-completion-harvest.ts:884`, `444`), so the 85–90% fruit-water reading is not priced as grain moisture. The immature grade is set by `harvestQualityOverlay` using `ideal_harvest_moisture_pct.max = 85` and stage.
- Drydown: `estimateFieldHarvestMoisturePct`/`drydownMoisture`/`moistureDiscountCents` are wired to grain paths only (the produce lot deliberately avoids them — but see M-03 for the observation preview).

## Outstanding

- **M-01** window is advisory; **M-03** produce moisture preview.
