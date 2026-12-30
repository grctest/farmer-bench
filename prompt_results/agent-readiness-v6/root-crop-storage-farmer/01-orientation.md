# Orientation

## Run context

Seed: not executed (intended `--seed 1`). Ruleset: `standard`. Opening: `standard` canonical
(40 acres F-001, two opening strips/zones, $100,000 cash, `buildStartingState`). Horizon: 365 days
(1 crop year; 4 phases/day). Runtime probe: not performed.

## Scope

`get_field_status`, `get_soil_status`, `get_crop_guide`, `get_weather_forecast`, and
`get_profit_levers`; verify planting/harvest windows, root price units, rotation pressure, and
storage prerequisites.

## Evidence matrix

| Stage check | Public tool / action | Exact schema | Registration & availability predicate | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV settlement | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Field status incl. potato cure forecast | `get_field_status` / `get_field_status` | Declared closed schema: `field_ids`/`fieldIds`, `include_zones`, `cursor` (0..), `limit` (1..25) | `observability.ts` order 1.5, domain `observe`, phase `*`, read-only, admitted | Builds per-field summary from `state.fields` + zones | None | None (read path; includes projected `potatoFieldCureForecast`) | Reads `field.cropStand`, `field.cropQuality.blightPressure`, `field.soil` | Returns `cureForecast` (potato only) with `gradeRisk` and `enablingTools: ['harvest_field','store_root_crop']` | None | `tools/registry/observability.ts#getFieldStatus`; `observe-views.ts` cureForecast block | source-verified |
| Soil status incl. rotation pressure | `get_soil_status` / `get_soil_report` (alias) | Alias schema; `fieldId`/`field_id` | `observability.ts` order 1.8, domain `observe`, phase `*`, read-only | Delegates to `get_soil_report` tool | None | None | Reads `state.fields[].soil`, `fieldHistory` | Returns `rotationPathogenPressure` (0..1 from `rotationPathogenPressure`) and soil nutrient/water readouts | None | `tools/registry/observability.ts#getSoilStatus`, `getSoilReport` | source-verified |
| Crop bulletin | `get_crop_guide` / `get_crop_guide` | Declared `crop`/`cropId`/`crop_id` + common keys | `observability.ts` order 16, domain `observe`, phase `*`, read-only | `get_crop_guide` handler resolves catalog crop profile | None | None | Reads `catalog.crops`, `catalog.grainHandling.profiles` | Returns planting/optimal/harvest windows, `basePrice`, `rootCrop`, `rootContractTerms`, `catalogDetail.handlingProfile`; **also returns grain-drying fields for roots (F24-08)** | None | `tools/registry/observability.ts#get_crop_guide`; `engine/crop-quality.ts#maxDryingAirTempCForCrop` | source-verified |
| Weather outlook | `get_weather_forecast` / `get_weather_forecast` | Declared `days` (integer 1..7), optional `fieldId` | `observe.ts` order 5, domain `observe`, phase `*`, read-only | Requires `context.seed`; rejects days outside 1..7 and last-day exhaustion | None | Reads seeded `dailyWeather`/`forecastWeather` | None | Returns 1..7 day point forecast + coarse band (p10/p50/p90 when `weather_premium` active) | None | `tools/registry/observe.ts#getWeatherForecast`; `engine/weather.ts#forecastWeather` | source-verified |
| Profit levers | `get_profit_levers` / `get_profit_levers` | Declared `focus` (string) | `profit-levers.ts` order 6, domain `finance`, phase `*`, read-only | Narrows `visibleValidatedProfitOpportunities` by `focus`; adds advisory economics band for a crop id | None | None | Reads profit opportunities and catalog crops | Lists `storage` lever `store_root_crop` ("a harvested lot"), cost levers, advisory `specialtyCropEconomicsBand` | None | `tools/registry/profit-levers.ts#getProfitLevers`; `engine/profit-opportunities.ts` | source-verified |

## Trace

- **Planting/harvest windows:** potato planting 25 Mar–5 May (optimal 5–25 Apr), harvest 15 Aug–15 Oct;
  sugar-beet planting 25 Mar–30 Apr (optimal 1–20 Apr), harvest 20 Sep–15 Nov. Windows are read from
  `catalog/data/crops/potato.json` and `sugar_beet.json` by `get_crop_guide` and enforced at booking by
  `harvestWindowBlock` (`registry-work-order-harvest.ts`) and the planting window/frost gates
  (`registry-work-order-planting.ts`). Both are inside the 365-day horizon for a single cycle; a second
  potato/sugar-beet planting cannot begin inside the same crop year's window.
- **Root price units:** catalog base prices are potato `1200 c/cwt` and sugar beet `4800 c/t`. Yield units
  are `cwt/ac` and `t/ac`. `marketPrice` defaults mirror the catalog (`engine/markets.ts`). Root lots carry
  `unit` from `stand.yieldUnit` at harvest (`crop-completion-harvest.ts`).
- **Rotation pressure:** `get_soil_status` publishes `rotationPathogenPressure`
  (`rotationPathogenPressure(field.fieldHistory, cropId)` from `crop-quality.ts`, 3-year interval for
  potato/sugar beet). `get_crop_guide` only adds a `sharedPathogenNote` for dry bean; potato/sugar-beet
  rotation penalty is applied silently into harvest `valueFactor` via `refinedRotationQualityFactor`
  (readable indirectly from the `rotationPathogenPressure` number).
- **Storage prerequisites:** `get_crop_guide` (`rootContractTerms.enablingTool`) points to
  `sign_marketing_contract`; `get_profit_levers` surfaces `store_root_crop`. Root storage requires a
  harvested lot carrying `storageQuality.storability`, `storedYearIndex` and `storedDay`
  (`store_root_crop` rejects with `NO_ROOT_QUALITY` otherwise), and a `cwt`|`t`|`short_ton` structure.
  A missing structure is auto-created and funded through `findOrCreateRootStructure` →
  `rootStoreBuildQuoteCents`/`fundRootStore`.

## Stage verdict

**Exposed / reachable (source-verified).** All five orientation tools are registered, provider-visible,
phase-unrestricted and read-only. Two defects were found in the orientation surface:

- **F24-08 (Medium)** — `get_crop_guide` reports `safeStorageMoisturePct: 15.5` (grain
  `ZONE_SAFE_MOISTURE_PCT`) and `maxDryingAirTempC: 60` for potato/sugar beet whose catalog handling
  profile has `safe_storage_moisture_pct: null` and 75–80% harvest water content. The same payload's
  `catalogDetail.handlingProfile` correctly shows `null`, so the guide contradicts itself.
- **F24-03 (High)** — `rootContractTerms` tells the agent the 0.8× spot/fallback applies without a
  contract, but potato is in `CONTRACT_SALE_STRICT_CROPS` and is hard-refused `NO_CONTRACT` at sale.

Runtime orientation was not re-probed.
