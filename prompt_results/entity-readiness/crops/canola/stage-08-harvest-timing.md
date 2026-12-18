# Stage 8 — Harvest timing: right / too early / too late

**Verdict: fully functional.** Gates E/R/X/F/O/S/P pass. Evidence class:
**source-verified**.

## Public tool / action and schema

- `get_field_status` (7-day predicted harvest moisture, harvest window, moisture
  gates), `get_crop_guide`, `predictedHarvestMoistureFor` via
  `w3-read-tools.ts`, `harvest_field` (order 18). Harvest schema admits combine
  settings, moisture/drydown overrides (echoed/advisory), `zoneId`/`zones[]`.

## Evidence matrix

| Claim | Symbol / file | Evidence class |
|---|---|---|
| Harvest window Jul 25–Aug 15 | `canola.json#harvest.window` (7/25–8/15); `observability.ts#get_field_status` publishes `harvestWindowRunDays`; `work-order-planning.ts#outsideCatalogWindowWarning` | source-verified |
| Field moisture 10–15%, ideal 8–9%, safe 8–10%, 13% severe gate, 50 lb/bu | `grain-handling.json#canola` (typical 10–15, ideal 8–9, safe 8–10, severe 13, test weight 50); `core/units.ts#BUSHEL_WEIGHT_POUNDS.canola = 50` | source-verified |
| Moisture coupled to harvest loss and drydown | `harvest-moisture.ts#estimateFieldHarvestMoisturePct`, `#moistureCoupledHarvestLossPct`, `#estimateFieldHarvestMoistureWithHumidityPct`; `harvest.ts#drydownMoisture`, `#moistureDiscountCents` | source-verified |
| Early: drying, shrink, immature dockage, low test weight | `drying.ts#estimateDrying` (dry-matter conserving), `harvest.ts#moistureDiscountCents` (2% of unit price per point), `elevator.ts#elevatorMoistureDisposition`, `harvestGrade` 15.5%/54 floor | source-verified |
| Late: pod shatter, seed drop, sprout/mycotoxin | `crop-quality.ts#canolaShatterPct` (max 25%), `timing-curves.ts#shatterLossFactor`, `observe-alerts.ts#canola shatter alert` (lines 1479–1490), `drying.ts#mycotoxinRiskIndex` | source-verified |
| Helpers consumed at settlement AND published in `get_field_status` | `crop-completion-harvest.ts#harvestShatterFactor`/`harvestMoisturePct` at settlement; `observability.ts` predicted moisture/harvest window/moisture gates (lines 1096–1197, 1957–1971) | source-verified |
| 50 lb/bu in moisture model; 0.65 stand flows to realised ceiling | `grain-handling.json#canola` + `oilseedLbPerBushel('canola') = 50`; `crop-completion.ts` 0.65 yieldPopulationFactor | source-verified |
| Drydown forecast visible before booking combine | `observability.ts#get_field_status` description explicitly lists "seven-day predicted harvest moisture"; `w3-read-tools.ts#predictedHarvestMoistureFor` | source-verified |

## Complete trace

- **Registration/availability:** reads always available; `harvest_field` phase
  M/A/E, binds a header-compliant combine or stays a proposal.
- **Handler → engine mutation:** harvest completion derives realized moisture,
  test weight, grade, dockage, shatter and nutrient export from persisted
  stand/weather (`crop-completion-harvest.ts`), then mints the lot.
- **Scheduler/Night:** `createSchedulerSystem` gates completion; Night storage
  pass starts the wet-holding clock at harvest.
- **Persisted state/invariants:** lot moisture/grade/test weight, field history,
  harvest summary; `assertStateInvariants` bounds quantities; integer bushels.
- **Observation/alert:** harvest window deadline, predicted moisture, shatter
  alert, moisture-gate disclosure; advisory labels on preview-only dock.
- **Ledger/NAV:** moisture discount/drying/freight posted at sale/settlement;
  growing crop NAV → lot NAV at harvest.
- **Repeatability:** deterministic drydown; guard paths (wet grain, frost) fail
  safe with explicit gates.

No open finding unique to this stage.
