# Stage 6 — Crop loss and quality

**Status: Partially functional (source-verified).** Aphid pressure reduces harvested **bushels**
through the persisted `cumulativeQuality` integral, and (only via the mis-wired path) could reduce
lot **value** via `pestValueFactor`. It does not lower soybean grade, and the profile's 20 % band
is not realised.

## Evidence matrix

| Channel | Code path | Effect | Class |
|---|---|---|---|
| Daily pest quality | `agronomy.ts:1729-1806` → `fieldPestQuality` → `pestQuality` → `phenology.ts#dailyQualityProduct` | `cumulativeQuality` `^0.22` (soybean pest weight) | source-verified |
| Yield | `yield.ts#biologicalYield(potential, cumulativeQuality)` → `harvestedYield` → `harvestedQuantity` | bushels reduced | source-verified |
| Lot price | `crop-completion-harvest.ts:1443-1463` `pestValueFactor` in `settledValueFactor` → `valueCentsPerUnit` | only when `diseasePressure > 0` (F-01) | source-verified |
| Grade | `harvestGradeForCrop` from moisture/test weight only; `quality.grade` is `null` for grain (`crop-quality.ts:1230-1238`) | grade unaffected by aphid | source-verified |
| Sale outlets | sale price reads lot `valueCentsPerUnit` and `grade` (`markets.ts`, `market-sale-paths.ts`) | persisted loss applies at every outlet | source-verified |

## Trace

- **Tool/action:** `harvest_field` (harvest work-order completion → `applyHarvestCompletion`).
- **Handler:** `crop-completion-harvest.ts` (`applyHarvestCompletion`).
- **Engine mutation:** `harvestToInventory` builds the lot (`harvestedQuantity`,
  `valueCentsPerUnit`, `grade`, `pestEconomics`).
- **Night caller:** `fieldPestQuality` runs in `createAgronomySystem` Night; harvest reads the
  persisted `stand.cumulativeQuality` and `field.cropQuality.settledPestProfileId`.
- **Persisted state:** `inventory` lot, `field.cropStand.cumulativeQuality`.
- **Observation:** field `pestPressure` block and `scouting.expectedLossPct`.
- **Ledger/NAV:** sale of the lot posts cash; lower quantity/value flows into NAV.
- **Invariants:** lot fields are bounded by storage invariants.

## Quantified source arithmetic (no runtime probe)

Soybean `CROP_STRESS_WEIGHTS.pest = 0.22`. `pestQualityFloor` for `soybean_aphid` is
`1 - 0.2 = 0.8` (0.55 under `pest_outbreak`). `fieldPestQuality` returns at least the floor, so:
- typical untreated: `cumulativeQuality ≈ 0.8^0.22 ≈ 0.952` → ≈ 4.8 % yield loss;
- outbreak: `cumulativeQuality ≈ 0.55^0.22 ≈ 0.876` → ≈ 12.4 % — but only when the raw
  `pestQuality` is below 0.55; realistic seeded insect pressure (`≈0.10–0.36`) gives
  `pestQuality ≈ 0.64–0.90`, so observed loss stays in the ≈ 5–9 % range.

This is well below the profile's 20 % `maxYieldLossPct`, so the Grade/A yield response advertised
by the profile is not delivered in an aphid-only year (F-01).

## Verdict

The loss is persisted and settled at every outlet (no report-only figure), but the magnitude is
the quality-integral magnitude, not the profile's published band, and grade is unaffected.
