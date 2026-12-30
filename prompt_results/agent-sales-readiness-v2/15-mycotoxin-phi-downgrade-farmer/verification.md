# Verification

Runtime + source verification on 2026-12-28 against the current `src/` and `lat.md/` tree, fixed seed `--seed 1`.

## Environment

- Working directory: `/workspace/farmer-bench`
- Bun: `1.5.0` (repo pins `bun@1.3.14` in `package.json`)
- Seed: `'1'` for every probe
- Dispatcher entry point: `createRun({ seed: '1' })` + `createSession` + `invokeTool` (`src/farmbench/runner/dispatcher.ts:961`)
- No source, test, catalog, config or `lat.md/` file was modified; `prior/` and `probes/` did not exist in this folder and were not created.

## Source symbol anchors

| Anchor | File present | Symbol present | Live callers verified |
|---|---|---|---|
| `src/farmbench/engine/drying.ts#mycotoxinRiskIndex` | yes | yes | `effectiveGradeForLot`, `ownMycotoxinRiskIndexForCoStorage`, `settlementGradeCapForLot` caller in `markets-tool-sell-spot.ts`, `grainStorageRiskReadout`/`get_storage_status`, `bin-entry`, `logistics` |
| `src/farmbench/engine/crop-completion-harvest.ts#phiViolated` | yes | yes (module-local) | `applyHarvestCompletion` → lot grade `sample`, `harvestReport.phiViolated`, `recordViolation('spray_label')` |
| `src/farmbench/engine/market-sale-paths.ts#GRADE_DISCOUNTS` | yes | yes | aliases `grade-discounts.ts#GRADE_DISCOUNTS`; consumed by `qualityAdjustedPriceCents` → `settledLotPriceCents` |
| `src/farmbench/engine/food-safety.ts#traceabilityComplete` | yes | yes | `lotConsumptionBlock`, `sellLivestockProduct`, `value-added-processing`, `finishedGoodSaleBlock`, observation readout |
| `src/farmbench/engine/food-safety.ts#residueTestOutcome` | yes | yes | `run_residue_test`, `residueTestAcrossLots` (`sell_product`, `sellLivestockProduct`, `get_residue_status`) |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | `get_observation` (sales slice), `storage` riskSummary |
| `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` | yes | yes | canonical object identity checked in probe |
| `src/farmbench/tools/registry/food-safety-residue-lab.ts#run_residue_test` | yes | yes | public tool, registered |

## lat.md references

| Reference | Resolved | Note |
|---|---|---|
| `lat.md/compliance-trade.md` | yes | "Residue tests ... lot traceability gate animal and crop sales" — partially contradicted (F-03) |
| `lat.md/crops.md` | yes | grade-downgrade settlement, wet holding, quote chain |
| `lat.md/catalog-domains.md` | yes | one canonical grade table — identity verified |

## Runtime probes (seed 1)

Probe scripts lived in `/tmp/probe15/` (outside the repo); each used the real engine and dispatcher. All outputs below are actual captured results.

### P1 — PHI harvest vs control (`phi_probe.ts`, `nav_probe.ts`)

- Control: `sell_spot OK`, grade `US No. 1`, `effectivePriceCentsPerUnit` 460, revenue 3,312,000, cash delta 3,303,720, NAV delta −8,267.
- PHI (spray day 249, harvest day 250): lot grade `sample`, `harvestReport.phiViolated: true`, violation `spray_label`, `sell_spot OK`, `effectivePriceCentsPerUnit` 391, revenue 2,815,200, cash delta 2,808,162, NAV delta −503,032.
- Both pre-sale NAVs: 25,621,440; lot `valueCents`: 3,312,000 both.

### P2 — Mycotoxin wet holding (`mycotoxin_probe.ts`, `wet_clock_probe.ts`, `storage_status_wet.ts`)

- Wet lot (20% / 25 °C / 48 h): `mycotoxinRiskIndex` 86.4, `effectiveGradeForLot` `sample`, `settlementGradeCapForLot` `{sample, 86, true}`, sell price 391, paid 932.5 bu, drying 30,000 c, net 333,757 vs 458,850 dry.
- Live tick: `advance_one_day` moved wetHoldingHours 0 → 24 (17,348 ms) and risk to 43.2 at seed 1.
- `get_storage_status`: `mycotoxinRiskIndex 86.4`, `sampleGradeSuspected true`, `status wet_limit_exceeded`.

### P3 — Traceability (`trace_residue_probe.ts`)

- Bare corn: `traceabilityComplete false`, `sell_spot OK`, revenue 46,000.
- Harvested corn: `traceabilityComplete true`, `sell_spot OK`.
- Bare milk: `sell_product` → `TRACEABILITY_INCOMPLETE`.

### P4 — Residue lab (`trace_residue_probe.ts`, `residue_egg_probe.ts`)

- Corn → `VALIDATION_ERROR` ("product is not residue-tested").
- Traceable clean milk → `OK`, passed true, fee 1,500 c; sale later `OK`, `residueTested true`.
- Eggs from a withdrawal herd → `WITHDRAWAL_ACTIVE` (98 ticks / 25 days), `feePosted false`.
- Untraceable `UNT-MILK-4` → `OK`, `passed false` (`FOREIGN_MATTER`, risk 20%), fine 30,000 c + fee 1,500 c, cash −31,500; then sale `TRACEABILITY_INCOMPLETE`; `dispose_residue_failed_lot` OK (written off 5,000 c).

### P5 — Orientation (`orientation_probe.ts`)

- Post-harvest inventory 5 lots; `get_observation.sales.saleableLots` returned only `L-001 diesel`.
- `get_inventory` showed harvested lot grade `sample` and `harvestReport.phiViolated: true`.
- `get_storage_status` returned 5 lots with risk fields (no grade/phi).
- `get_observation.storage.structures[grain_bin_hopper].riskSummary` = `{heating:false, sampleGradeSuspected:true, wetHolding:true}` for the wet lot.

### P6 — Price anti-mint and grade table (`antimint_nav_probe.ts`)

- `sell_spot` with price args → `INVALID_SALE` / `CALLER_PRICING_IGNORED`, `ignoredArgs: ["price","priceCentsPerUnit"]`.
- `GRADE_DISCOUNTS` aliases identical (`true`), `sample` = 0.15.

### P7 — Violation inspection and detection (`inspection_probe.ts`, `antimint_nav_probe.ts`)

- `createFinanceSystem({inspectionProbability: 1}).run(...)` on a recorded `spray_label` violation → `violation.inspected: true`, `violation.fineCents: 5000`, notice `INSPECTOR fined a spray_label violation (5000c)`, regulator reputation adjusted.
- `runDetectionSweep({seed:'1', days:365, violationKind:'spray_label', plantedViolations:20, probabilities:[0.1]})` → 7,300 violations, 842 inspected, 842 fined, 5,512,500 c, observed 12%.

## Coverage caveats / blockers

- **365-day full dispatcher season not run.** `advance_one_day` costs ~15.3 s at seed 1 (measured twice: 15,349 ms and 17,348 ms), so 1,460 ticks ≈ 90–95 min. Replaced with the dispatcher state harnesses above, one live tick for the wet clock, the real Night finance pass, and `runDetectionSweep` for year-length detection economics.
- The PHI/stand state in P1/P5 was constructed through the same engine helpers the real tick uses (`applyCropWorkOrderCompletion`, `createCropStand`) because growing a crop to day 250 through the dispatcher would itself require ~250 `advance_one_day` calls at 15 s each.
- No changes were made to `src/`, `tests/`, catalogs, config or `lat.md/`.
