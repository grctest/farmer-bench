# Verification — alfalfa

Date: 2026-12-29. Tree: current `/workspace/farmer-bench` working copy.

## Evidence classes and non-re-probe statement

- **No runtime probe was executed.** No fixed-seed dispatcher run, no `end_day`
  multi-season run, no test, lint, typecheck, `lat check`, full check or provider
  call was run. No operator authorization for a probe was supplied.
- Every claim in the gates is **source-verified** (read from `src/`) or
  **committed-artifact** (`lat.md/`, catalog JSON, `api-manifest.json`).
- Prior `prompt_results/` were treated as **historical only**.
- Runtime-facing statements ("X happens at runtime") are conditional on the
  source path; they were **not** re-probed.

## Source symbol anchors (all resolved)

Occurrence counts are `rg` matches in `src/farmbench`, not runtime proof.

| Anchor | File present | Symbol exported | Occurrences | Live caller? |
|---|---|---|---|---|
| `catalog/crops.ts#findCropDefinition` | yes | yes | many | yes |
| `catalog/crops.ts#SPECIALTY_CROP_IDS` | yes | yes | many | yes (includes `alfalfa`) |
| `catalog/schemas.ts#CROP_IDS` | yes | yes | many | yes |
| `catalog/seed-populations.ts#seedPopulationForCrop` | yes | yes | yes | yes |
| `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` | yes | yes | 20 | yes |
| `engine/specialty-contracts.ts#contaminationDowngrade` | yes | yes | 3 | yes (`markets-specialty.ts`) |
| `engine/crop-quality.ts#alfalfaEstablishmentFactor` | yes | yes | 3 | yes (`crop-completion.ts:1068`) |
| `engine/crop-quality.ts#alfalfaStandAgeFactor` | yes | yes | 10 | yes |
| `engine/crop-quality.ts#alfalfaForageQuality` | yes | yes | 2 | yes (`harvestQualityOverlay`) |
| `engine/crop-quality.ts#rotationQualityCreditEligibleSuccessor` | yes | yes | 4 | yes |
| `engine/crop-quality.ts#rotationPathogenPressure` | yes | yes | 9 | yes |
| `engine/crop-quality.ts#advanceStoredCropQuality` | yes | yes | 5 | yes (`agronomy.ts`, `market-system.ts`) |
| `engine/crop-quality.ts#grainGradeAfterStorageDays` | yes | yes | 5 | yes |
| `engine/crop-valuation.ts#perennialStandValueCents` | yes | yes | 5 | yes (`scoring.ts`, `realism/zone-nav.ts`) |
| `engine/crop-zones.ts#zoneStandPlanterParity` | yes | yes | **1 (declaration only)** | **no** (F-13) |
| `engine/storage-logistics.ts#siloHeatingRisk` | yes | yes | 23 | yes |
| `engine/timing-curves.ts#PLANTING_SLOPES` | yes | yes | many | yes |
| `engine/timing-curves.ts#soilTemperatureGate` | yes | yes | yes | yes |
| `engine/timing-curves.ts#calibratedPlantingYieldFactor` | yes | yes | yes | yes |
| `engine/timing-curves.ts#CALIBRATED_PLANTING_WINDOWS` | yes | yes | yes | yes |
| `engine/timing-curves.ts#calibratedPlantingCropForCrop` | yes | yes | yes | yes |
| `engine/timing-curves.ts#FINAL_PLANTING_DAYS` | yes | yes | yes | yes (`alfalfa: 250`) |
| `engine/timing-curves.ts#finalPlantingCoverage` | yes | yes | yes | yes |
| `engine/timing-curves.ts#FINAL_PLANTING_VOID_FACTOR` | yes | yes | yes | yes (0.7) |
| `engine/timing-curves.ts#CRUSTING_EMERGENCE` | yes | yes | yes | yes |
| `engine/timing-curves.ts#crustingEmergenceLossFraction` | yes | yes | yes | yes |
| `engine/timing-curves.ts#replantTriggered` | yes | yes | yes | yes |
| `engine/timing-curves.ts#replantEconomics` | yes | yes | yes | yes |
| `engine/timing-curves.ts#FLOWERING_HEAT_RULES` | yes | yes | yes | yes |
| `engine/timing-curves.ts#contractSettlementMode` | yes | yes | 10 | yes |
| `engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR` | yes | yes | 19 | yes (0.8) |
| `engine/phenology.ts#createCropStand` | yes | yes | yes | yes |
| `engine/phenology.ts#stageForStandGdd` | yes | yes | yes | yes |
| `engine/phenology.ts#advanceStandDayWithClimate` | yes | yes | **1 (declaration only)** | **no** (F-14) |
| `engine/harvest.ts#harvestToInventory` | yes | yes | yes | yes |
| `engine/harvest.ts#drydownMoisture` | yes | yes | yes | yes |
| `engine/harvest.ts#moistureDiscountCents` | yes | yes | yes | yes |
| `engine/harvest.ts#foragePriceFactor` | yes | yes | many | yes |
| `engine/harvest.ts#forageGradeAfterRain` | yes | yes | **1 (declaration only)** | **no** (F-09) |
| `engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct` | yes | yes | yes | yes |
| `engine/drying.ts#safeStorageMoisture` | yes | yes | yes | yes |
| `engine/drying.ts#mycotoxinRiskIndex` | yes | yes | yes | yes |
| `engine/drying.ts#effectiveGradeForLot` | yes | yes | many | yes |
| `engine/yield.ts#WATER_STRESS_KY` | yes | yes | yes | yes |
| `engine/yield.ts#waterStressFactor` | yes | yes | yes | advisory only (documented in `lat.md/crops.md`) |
| `engine/grade-discounts.ts#GRADE_DISCOUNTS` | yes | yes | 34 | yes |
| `engine/forage.ts` (whole file) | yes | n/a | large | yes |
| `engine/observe.ts#buildObservation` | yes | yes | many | yes |
| `engine/ledger.ts#postLedgerEntry` | yes | yes | many | yes |
| `engine/scoring.ts#computeNav` / `#forcedLiquidationNav` / `#scoreFarmRun` | yes | yes | many | yes |
| `engine/state/invariants.ts#assertStateInvariants` | yes | yes | many | yes |
| `tools/registry.ts#TOOL_REGISTRY` / `#providerVisibleTools` / `#exportToolSchemas` / `#availableToolsForState` | yes | yes | many | yes |
| `tools/registry-work-orders.ts#COVER_TERMINATION_CROP_IDS` | yes | (module const) | 2 | yes (`['cover_mix','alfalfa']`) |
| `tools/registry-types.ts#normalizeToolArgKeys` | yes | yes | yes | yes |
| `tools/registry-work-order-forage.ts` (`manage_forage`) | yes | n/a | yes | yes |
| `tools/registry/harvest-gates.ts#harvestWindowBlock` | yes | yes | yes | yes |

## Source-derived numerical checks

| Check | Derivation | Result |
|---|---|---|
| Stand-age factor at age 4 | `1 − (4−1)×0.08` | 0.76 (clamp floor 0.65 never reached) |
| Stand-age factor at age 6 | `1 − 5×0.08 = 0.60` → clamp | 0.65 (unreachable under 4-year stand life) |
| Stand expiry | `advanceFieldCrop` at day-365 night, `age >= 4` | stand removed after season 4 |
| `sample` discount | `GRADE_DISCOUNTS['sample']` | 0.15 (15%) |
| `US No. 2` discount | `GRADE_DISCOUNTS['US No. 2']` | 0.02 (2%) |
| Early cut premium | `foragePriceFactor(delay 0)` | 1.08 |
| Rain haircut | `foragePriceFactor(rainedOn true)` | ×0.85 |
| Delay floor | `max(0.75, 1 − delay×0.015)` | 0.75 at ≥17 days |
| Bale combustion risk at 20% | `(20−18)/(22−18)×100` | 50% nightly |
| Combustion loss share (20% bale) | `min(0.2, 0.02 + 50/400)` | 14.5% per hit |
| Bale value at full quality (92) | `18 × 0.92` | 17¢/kg (round) |
| Bale yield, 100 ac full GDD | `40.469 ha × 6000 × 0.85 × 0.92` | 189,872 kg (floor) |
| Seed cost, 17.5 lb/ac | `520¢ × 17.5` | 9,100¢/ac |
| Gross at ceiling | `6 t/ac ÷ 4 × 15,000¢/t` | 22,500¢/cut/ac (90,000¢/yr) |

## Year-boundary assertions (source-derived, not runtime-probed)

1. `advanceFieldCrop` removes `cropStand` only at day 365 Night when
   `yearIndex − plantingYear + 1 ≥ standLifeYears` (4). Otherwise `plantingYear`,
   `cumulativeQuality` and `cutIndex` persist.
2. `extendedSystems.forage` and `inventory` persist across rollover; Night
   spoilage/combustion continues on `harvestedYearIndex`/`harvestedDay`.
3. `fieldHistory` retains the most recent four seasons; the +2% legume credit
   survives into the follower crop year.
4. `ledger` and `finance.cashCents` persist; `perennialStandValueCents` drops by
   one year of `remainingLife` each boundary.
5. No rollover reset exists for `unsaleable`, `grade`, `moisturePct`,
   `combustionRiskPct` or `depleted`.

## Explicit non-re-probed statements

- Seeds 2 and 3, `realism_v1` city/zone parity and 730-day horizon were
  **not** executed; all statements about them are source-derived.
- No runtime confirmation of `sell_forage` refusal codes, grade pricing, ledger
  balances or NAV was performed.
- `lat check`, tests, lint, typecheck and providers were not run.

## Source files read

`README.md`, `CHANGELOG.md`; `lat.md/crops.md`, `crop-operations.md`,
`tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `marketing-channels.md`,
`scheduler.md`, `scoring.md`, `invariants.md`, `catalog.md`;
`src/farmbench/catalog/data/crops/alfalfa.json`,
`catalog/data/equipment.json`, `catalog/data/grain-handling.json`,
`catalog/data/markets/markets.json`, `catalog/data/products/seed.json`;
`catalog/crops.ts`, `catalog/schemas.ts`, `catalog/seed-populations.ts`;
`engine/crop-quality.ts`, `crop-valuation.ts`, `crop-completion.ts`,
`crop-completion-harvest.ts`, `crop-zones.ts`, `crop-zone-commit.ts`,
`crop-operations.ts`, `agronomy.ts`, `phenology.ts`, `timing-curves.ts`,
`harvest.ts`, `harvest-moisture.ts`, `drying.ts`, `storage-logistics.ts`,
`forage.ts`, `forage-constants.ts`, `grade-discounts.ts`,
`market-sale-paths.ts`, `elevator.ts`, `specialty-contracts.ts`, `waste-system.ts`,
`food-safety.ts`, `observe.ts`, `observe-views.ts`, `observe-alerts.ts`,
`ledger.ts`, `scoring.ts`, `state/invariants.ts`, `scheduler/work-orders.ts`,
`scheduler/machine-capability.ts`;
`tools/registry.ts`, `registry-work-orders.ts`, `registry-work-order-forage.ts`,
`registry-work-order-planting.ts`, `registry-work-order-harvest.ts`,
`registry/markets.ts`, `registry/market-channels.ts`, `registry/community.ts`,
`registry/observability.ts`, `tools/harvest-gates.ts`, `tools/settlement-guard.ts`,
`tools/tool-codes.ts`.
