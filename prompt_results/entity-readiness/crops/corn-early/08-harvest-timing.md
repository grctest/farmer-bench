# 08 — Harvest timing: right, too early, too late

**Scope:** Sep 5–Oct 15 harvest window, inherited corn grain-handling moisture profile, drydown, discounts and late-loss factors.

**Run identity:** seed 1, `standard`, default opening, `full`/`herd`, `baseline`, 365 days. Evidence: `source-verified` + `committed-artifact`; no runtime probe.

## Evidence matrix

| Gate | Check | Result | Evidence |
|---|---|---|---|
| Exposed | Harvest window Sep 5–Oct 15 | pass (`corn_early.json`) | committed-artifact |
| Effective | Profile resolves to inherited corn at harvest | pass — `crop-completion-harvest.ts:815` aliases `corn_early → corn` | source-verified |
| Effective | Field moisture 20–28%, ideal 15–20%, safe 13–15%, severe 22% | pass (`grain-handling.json` corn row via alias) | committed-artifact + source-verified |
| Effective | Shrink 1.3–1.4¢/bu/pt, drying 4–8¢/bu/pt | pass (inherited corn profile) | committed-artifact |
| Effective | `estimateFieldHarvestMoisturePct` | pass (`harvest-moisture.ts:30`) | source-verified |
| Effective | `moistureCoupledHarvestLossPct` | pass (`harvest-moisture.ts:378`) | source-verified |
| Effective | `drydownMoisture` / `moistureDiscountCents` | pass (`harvest.ts:255,306`) | source-verified |
| Effective | `shatterLossFactor` | pass (`timing-curves.ts:699`) | source-verified |
| Effective | `lodgingLossFactor` | advisory-only; live path is `lodgingStressFactor` (documented) | source-verified |
| Observable | Drydown forecast before booking combine | pass — field explain block and observation publish settled moisture | source-verified |
| Observable | `get_crop_guide` advertises the inherited safe moisture/test weight | **fail** — guide returns fallback 15.5 / null (F-03) | source-verified |

## End-to-end trace

1. **Harvest booking:** `harvest_field` checks the harvest window and field conditions; the work order is queued/bound.
2. **Moisture settlement:** `applyHarvestCompletion` resolves the handling profile via the `corn_early → corn` alias, then `estimateHarvestMoisture` (`estimateFieldHarvestMoisturePct` plus microclimate drydown override) and `excessNitrogenHarvestOverlay` produce the settled moisture.
3. **Dockage:** `moistureCoupledHarvestLossPct` adds loss for wet/dry grain and delay; `shatterLossFactor` (and `lodgingStressFactor` for lodged stands) apply late-harvest loss; `moistureDiscountCents` and the corn shrink/drying profile price the dockage.
4. **Observation:** the field explain block calls the same helpers (`estimateHarvestMoisture`, `harvestTestWeightLbPerBu`, `harvestQualityOverlay`) so the published forecast matches settlement.
5. **Late-frost note:** `FROST_CROP_HARDINESS_C` is +2 °C for both corn ids, so the shorter season reduces (not eliminates) exposure through earlier maturity.

## Stage verdict

**Functional (source-verified) for the settlement path; discovery mismatch on the guide (F-03).** Moisture, drydown, shrink and drying all resolve from the inherited corn profile at harvest; `get_crop_guide` fails to advertise it. No runtime probe was performed.
