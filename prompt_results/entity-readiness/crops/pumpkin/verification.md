# Verification

Source-only re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. No runtime probe, `bun test`, check chain or live provider was run. All rows are `source-verified`.

## Source symbol anchors (prompt-cited)

| Anchor | File | Symbol | Exported | Identifier occurrences in `src/` (non-test) |
|---|---|---|---|---|
| `catalog/crops.ts#loadCropCatalog` | yes | yes | yes | 5 |
| `catalog/schemas.ts#CROP_IDS` | yes | yes | yes | 22 |
| `catalog/seed-populations.ts#seedPopulationForCrop` | yes | yes | yes | 11 |
| `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` | yes | yes | yes | 22 |
| `engine/timing-curves.ts#PLANTING_SLOPES` | yes | yes | yes | 17 |
| `engine/timing-curves.ts#soilTemperatureGate` | yes | yes | yes | 5 |
| `engine/timing-curves.ts#FINAL_PLANTING_DAYS` | yes | yes | yes | 5 |
| `engine/timing-curves.ts#CONTRACT_GATED_CROPS` | yes | yes | yes | 3 |
| `engine/timing-curves.ts#contractSettlementMode` | yes | yes | yes | 10 |
| `engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR` | yes | yes | yes | 19 |
| `engine/phenology.ts#createCropStand` | yes | yes | yes | 11 |
| `engine/yield.ts#WATER_STRESS_KY` | yes | yes | yes | 8 |
| `engine/yield.ts#waterStressFactor` | yes | yes | yes | 11 (advisory-only, no production caller) |
| `engine/crop-nutrients.ts#applyCropNutrientUptake` | yes | yes | yes | 4 |
| `engine/nutrient-demand.ts#cumulativeBetaUptake` | yes | yes | yes | 2 |
| `engine/harvest.ts#harvestToInventory` | yes | yes | yes | 11 |
| `engine/harvest.ts#moistureDiscountCents` | yes | yes | yes | 17 |
| `engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct` | yes | yes | yes | 2 |
| `engine/crop-quality.ts#advanceStoredCropQuality` | yes | yes | yes | 5 |
| `engine/storage-logistics.ts#binMixingSpoilageShare` | yes | yes | yes | 3 |
| `engine/market-sale-paths.ts#settledLotPriceCents` | yes | yes | yes | 32 |
| `engine/market-sale-paths.ts#GRADE_DISCOUNTS` | yes | yes | yes | 34 |
| `engine/elevator.ts#buildSettlementTicket` | yes | yes | yes | 13 |
| `tools/registry.ts#exportToolSchemas` | yes | yes | yes | 13 |
| `engine/tick.ts#runTick` | yes | yes | yes | 9 |
| `engine/observe.ts#buildObservation` | yes | yes | yes | 29 |
| `engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 517 |
| `engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 27 |
| `engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 32 |

## Post-remediation symbols (prompt "current notes")

| Anchor | Occurrences (non-test) | Notes |
|---|---|---|
| `engine/agronomy.ts#waterStressKyDiagnostics` | 11 | live (observe-alerts, observe-views, registry/observability) |
| `engine/agronomy.ts#etWaterQualityCounterfactual` | 2 | consumed by `etWaterQualityFactor` |
| `engine/weather.ts#cropCoefficient` | 3 | live |
| `engine/weather.ts#CROP_COEFFICIENT_STAGE_BANDS` | 2 | live |
| `engine/weather.ts#dailyWeather` | 97 | live |
| `engine/weather.ts#weatherYearFor` | 1 | declaration-only (test-only) — L-01 |
| `engine/phenology.ts#stageForStandGdd` | 2 | live |
| `engine/phenology.ts#solarGddModifier` | 2 | live |
| `engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS` | 7 | live |
| `engine/phenology.ts#advanceStandDayWithClimate` | 1 | declaration-only (test-only) — L-01 |
| `engine/phenology.ts#advanceCropStandTick` | 10 | live per-day stand authority |

## Source files read

- `src/farmbench/catalog/data/crops/pumpkin.json`, `catalog/data/grain-handling.json`, `catalog/data/markets/markets.json`
- `src/farmbench/catalog/{crops,schemas,seed-populations,loader}.ts`
- `src/farmbench/engine/{timing-curves,yield,phenology,crop-nutrients,nutrient-demand,harvest,harvest-moisture,crop-quality,storage-logistics,market-sale-paths,elevator,specialty-contracts,agronomy,agronomy-field-weather,crop-zones,crop-completion,crop-completion-harvest,crop-zone-commit,pests,soil,soil-grading,bees,pollination-crops,field-history,observe,observe-views,observe-alerts,grade-discounts,market-system,drying,food-safety,tick,ledger,scoring,state/invariants}.ts`
- `src/farmbench/tools/{harvest-gates,work-order-planning,work-order-label-checks,registry}.ts` and `tools/registry/{observability,markets-tool-sell-spot,markets-specialty,market-channels,markets,logistics,storage,registry-work-order-harvest,registry-work-order-planting}.ts`, `tools/registry/{field-work-resistance,work-order-harvest}` where referenced
- `src/farmbench/engine/scheduler/{capacity,machine-capability}.ts`

## lat.md references resolved

`lat.md/{crops,crop-operations,land-water,weather,nutrient-herd-detail,scheduler,machinery-labor,marketing-channels,events-markets,finance,tool-catalog,tool-domains,tool-plumbing}.md`, `README.md`, `CHANGELOG.md` — all present.

## Method

- For each prompt anchor: file presence, exact symbol presence, export status, and identifier occurrences across non-test `src/` via `rg -w`.
- For each stage: traced tool registry → availability → handler → engine mutation → scheduler/Night → observation/alert → ledger/NAV → invariant.
- Evidence classes: `source-verified` for all claims; no `runtime-probed`, `committed-artifact` or `historical` claim carries weight here.

## Not verified (candidates for a fixed-seed runtime probe)

- A 365-day pumpkin season: planting, pollination set, harvest, storage rot, graded sale, cash/NAV, terminal invariants.
- A second pumpkin season: rotation interval 2 penalty, disease pressure, field-history rollover.
- Guard paths: late planting past day 160, frost-killed stand, missing pollination, wet/chilled holding, NO_CONTRACT sale refusal.
- Seed/ruleset/opening-scenario/horizon fixed for any such probe (none selected because no probe was run).

## Post-remediation verification (2027-01-02)

Targeted checks only (no full-suite sweep, no golden regeneration). Commands and
results:

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/crops-pumpkin.test.ts` | 32 pass, 1 fail — `PF-PUMPKIN-11 sell_spot publishes a per-lb quote` returns `DELIVERY_REQUIRED` from pre-existing shared-tree delivery enforcement (unrelated to these findings). All new regressions pass. |
| `bun test tests/contract-sale-gate.test.ts tests/unit/engine/crop-completion.test.ts` | 14 pass, 1 fail — pre-existing `bale_straw` residue expectation in `contract-sale-gate.test.ts`; contract gate + crop completion pass. |
| `bun test tests/unit/engine/zoned-harvest-parity.test.ts` | 8 pass, 2 fail — pre-existing shared-tree hive-density / sclerotinia parity failures. |
| `bun test tests/unit/engine/enh-zoned-harvest-settlement.test.ts` | 10 pass, 2 fail — F-00 zoned pumpkin harvest passes (updated to day 225 + open contract); one pre-existing wet-zone storability failure. |
| `bun test tests/unit/v6-harvest-logistics-farmer.test.ts` | 19 pass, 0 fail. |
| `bun test tests/unit/agent-readiness-root-crop-v6.test.ts tests/unit/entity-readiness/crops-potato-impl.test.ts` | 34 pass, 0 fail. |
| `bunx biome check <touched files>` | No new diagnostics; one pre-existing `logistics.ts` import-order error from another worker remains. |
| `timeout 90 bun run types` | Whole-repo `tsc --noEmit` did not finish inside the scoped timeout on this shared tree; scoped Bun tests verify the touched paths. |

New/updated regression tests live in
`tests/unit/entity-readiness/crops-pumpkin.test.ts` under
`CROPS-PUMPKIN impl: H-01, M-01..M-05 regressions` (plus updated
`PF-PUMPKIN-02`, `PF-PUMPKIN-03`, `PF-PUMPKIN-07` and the F-00 pumpkin harvest
fixture in `tests/unit/engine/enh-zoned-harvest-settlement.test.ts`).

### Artifacts not regenerated

No golden/reference/API-manifest artifact was regenerated. Harvest value-factor
expectations that pin the old pollination value-only design are now stale only
in the shared-tree parity suite (pre-existing failing assertions listed above);
the economic result stays **not re-probed**.
