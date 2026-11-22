# Findings and fixes — stock-water-freezing farmer

Severity-ranked findings from a source-verified audit of the stock-water-freezing operational loop. Every section-4 symbol was opened in source and its callers traced across `src/` (tool registry, dispatcher schemas, night passes, settlement, scoring). The intended fixed-seed dispatcher/driver probe could not run because this environment injects `EIO reading ...` failures on many `src/**` files and on the available `bun` binaries; no live model provider was used. Profit findings rest on the committed `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | `manage_water_ops action=heater` charges $3,500 but writes `waterOps.heatedTroughs`, which no tick reads; the live heater flag is a different seam. | 4, 6 |
| F-02 | **High** | The effective `heated`/`hours` arguments are absent from the closed provider schema; `thaw` is undiscoverable. | 4 |
| F-03 | **High** | No forecast-driven freeze alert; `checkStockWater` is a manual per-herd call and the only warning source. | 1, 2, 6 |
| F-04 | **High** | `paddockWaterShare` has no caller and paddock water can never be heated; partial freezes are unpriced. | 1, 5 |
| F-05 | Medium-High | `winterRationForHousing` assumes `confined == heated` but the tick uses an explicit flag; `iceBreakingHoursPerDay` is dead. | 5 |
| F-06 | Medium-High | Reserve report is a caller-supplied projection; standard observation shows no frozen share or thirst tiers; flat +30 L/tick recharge. | 1, 3 |
| F-07 | Medium | Freeze alerts have no `enablingTool`, scan only the last 3 checks, never escalate, and falsely clear after a no-op heater. | 6 |
| F-08 | Medium | Freeze curve breakpoints are provisional constants with no calibration band or source. | 2 |
| F-09 | **Critical** | No fixed seed is profitable and no stock-water/freeze driver or counterfactual exists. | 7 |
| F-10 | **Critical** | Thirst mortality cuts `head` but not `valueCents`, so NAV barely prices frozen-water losses; no heater asset credit. | 7 |

---

## F-01 — Critical — the documented trough heater is notice-only

- **Evidence:** `installTroughHeater` (`src/farmbench/engine/water-operations.ts:216-248`) pays `TROUGH_HEATER_COST_CENTS = 3_500` to `repairs` via `pay` (`:97-117,233-239`) and appends the herd id to `WaterOpsState.heatedTroughs` (`:52-56,242-245`). A repo-wide caller trace finds that field read only by `checkStockWater` (`:261-262`), `waterOpsAlerts` (indirectly, `:433-441`), the `status` branch of `src/farmbench/tools/registry/water-operations.ts:136-163`, and the invariant cap at `src/farmbench/engine/state/invariants-extra.ts:905-910`. The nightly freeze fold reads a different field: `thermalReserveForHerd` uses `herd.waterQuality.heated === true` (`src/farmbench/engine/livestock-tick.ts:179-190`) and `waterAvailability` uses `herd.waterQuality?.heated ?? false` (`:711-713`). No code bridges the two. [[lat.md/land-water#Water operations]]
- **Effect:** after the documented purchase, `checkStockWater` reports `heated:true` and the freeze alert clears, but a −10 °C night still leaves 75% of water frozen and applies full shortfall mortality. The persona pays for protection it does not receive.
- **Fix:** in `installTroughHeater`, also write `waterQuality: { ...herd.waterQuality, heated: true, frozenFraction: 0 }` on the target herd and return `data: { id, costCents, heated: true }`; update `waterOpsFor`/`checkStockWater` to read the same effective flag. Alternatively thread `waterOpsFor(state).heatedTroughs` into `LivestockHerdTickContext` (`livestock-tick.ts:134-139`) and OR it with `herd.waterQuality.heated` in both nightly call sites, preserving [[lat.md/design-decisions#Cycle-free module graph]]. Add a seeded integration test comparing heated vs unheated control on the same freeze night (head, condition, `frozenFraction`).

## F-02 — High — the effective heater argument is hidden from the provider schema

- **Evidence:** `manage_livestock` reads `input['heated']` in the water-test and fill handlers (`src/farmbench/tools/livestock/registry-livestock.ts:921,1142-1146`), but `heated` is absent from `V3_HANDLER_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:16-102`), `COMMON_TOOL_ARG_KEYS` (`:115-237`), and `tools.manage_livestock` in `input-schema-fallbacks.json`. The generated provider schema is closed (`src/farmbench/tools/registry.ts:234-247`, `additionalProperties: false` at `:241`). The exposed `heatedWater` key (`input-schema-fallbacks.ts:46`) feeds only advisory `reserveQualityReport` calls (`src/farmbench/tools/registry/foundation.ts:180-190`; `src/farmbench/tools/livestock/registry-livestock-depth.ts:166-175`). `hours` is also absent, so `thaw` (`registry-livestock.ts:1012-1052`) always defaults to 1 hour. [[lat.md/tool-domains#Schema fallbacks]]
- **Effect:** a native tool-calling agent cannot send the only flag the tick honors. The working escape hatch `manage_livestock action=water mode=thaw` uses `mode` (which is exposed) and default `hours=1`, but it is not named in the focused docs or in any alert.
- **Fix:** add `heated` and `hours` to `V3_HANDLER_ARG_KEYS` and regenerate both `input-schema-fallbacks.ts` and `input-schema-fallbacks.json`; add `mode: 'thaw'` to the `manage_livestock` description and to the `RESERVE_ALERT`/freeze-alert `enablingTool` payloads; add a schema regression asserting a `heated:true` tool call validates.

## F-03 — High — no forecast-driven freeze warning

- **Evidence:** `waterOpsAlerts` (`src/farmbench/engine/water-operations.ts:408-444`) is wired into `buildObservation` (`src/farmbench/engine/observe.ts:154,963`), but it only reads existing `troughChecks`; `checkStockWater` must be invoked per herd (`:251-279`). `buildObservation`'s ~30 alert sources (`observe.ts:930-969`) contain no projection of `tMinC` into a frozen share, and `forecastWeather` (`src/farmbench/engine/weather.ts#forecastWeather`) is not consumed by any alert. [[lat.md/weather#Forecasts]] [[lat.md/tools#Observations]]
- **Effect:** the agent learns a herd is freezing only after spending a tool call on a check, or after the night has already applied the loss. Reserve planning is reactive.
- **Fix:** add `freezeForecastAlerts()` to `buildObservation` using `dailyWeather(seed, day+1).tMinC` and `waterFreezeFraction`, with per-herd projected frozen share and `enablingTool: 'manage_livestock'`; include a 14-day freeze-day count from a bounded per-herd counter in `WaterOpsState` (`water-operations.ts:52-56`).

## F-04 — High — `paddockWaterShare` is dead and paddock heaters cannot be installed

- **Evidence:** `paddockWaterShare` (`src/farmbench/engine/grazing.ts:375-383`) has zero callers repo-wide. `checkRotation` refuses hard-frozen paddocks using `waterFreezeFraction(tMinC, paddock.waterHeated) >= 0.5` (`grazing.ts:335-372`) and is genuinely called by `src/farmbench/tools/registry/housing.ts:388,455,486` and `src/farmbench/engine/intercropping.ts:262`, but `waterHeated` is always initialized to `false` (`registry/housing.ts:54,85`) and never written true anywhere in `src/`. `grazePaddock` (`grazing.ts:209`) does not scale intake by the share. [[lat.md/livestock-systems#Housing and grazing]]
- **Effect:** hard-frozen paddocks are correctly rested, but the documented heater escape (the rotation refusal's own message at `grazing.ts:361`) is unreachable, and a partially frozen paddock is grazed as if fully drinkable.
- **Fix:** add a priced `manage_housing` action writing `waterHeated:true` with a bounded expiry and a ledger posting; call `paddockWaterShare` in `grazePaddock` and include `frozenWaterShare`/`waterHeated` in `checkRotation` success data and `manage_housing status`; add a seeded −4 °C test (heated paddock grazed at full share, unheated refused).

## F-05 — Medium-High — inconsistent heater semantics between winter ration and drinkable water

- **Evidence:** `winterRationForHousing` sets `heated = input.housing === 'confined'` (`src/farmbench/engine/grazing.ts:440`), yielding `frozenWaterFraction = 0` for confined herds, while the tick's `waterAvailability` uses only `herd.waterQuality?.heated` (`src/farmbench/engine/livestock-tick.ts:711-713`). `iceBreakingHoursPerDay` is produced at `grazing.ts:402,473` and never read by any tool, settlement, or ledger path.
- **Effect:** a confined herd is "heated" for hay/silage math but unheated for drinkable water; the heater-vs-ice-breaking tradeoff is unpriced.
- **Fix:** define one `effectiveWaterHeated(herd, housingKind, waterOps)` helper and use it in both paths; either post `iceBreakingHoursPerDay` into the labor/ledger pass or delete the field; add a parity test that confined-unheated and range-heated herds agree across both paths.

## F-06 — Medium-High — reserve report is a projection; thirst tiers missing in standard runs

- **Evidence:** `reserveQualityReport` (`src/farmbench/engine/livestock-reserves.ts:289-342`) is called only by `get_herd_status` (`src/farmbench/tools/registry/foundation.ts:180-190`) and the depth action (`src/farmbench/tools/livestock/registry-livestock-depth.ts:166-175`); both pass caller-supplied `tMinC`/`heatedWater` (the depth handler defaults `tMinC` to 10 at `registry-livestock.ts:155-163`). Graded thirst tiers are materialized only through `rollupCohortsHungerThirst` → `cohortHealth` (`livestock-reserves.ts:598-629`; `src/farmbench/engine/livestock-cohorts.ts:1395`; `src/farmbench/engine/livestock-detail-tick.ts:423`), not in the standard tick or `observe.ts:708-719`. `updateLivestock` adds a flat `+30` litres per herd per tick (`src/farmbench/engine/livestock.ts:122`) with no head/season/price dependence; opening herds start at zero (`src/farmbench/engine/scenario.ts:112-121`). [[lat.md/nutrient-herd-detail#Reserves and mortality]]
- **Effect:** the alert can say "safe" on a hard-freeze day if arguments are omitted, the agent cannot see parched heads in a standard run, and small herds are carried by unpriced water.
- **Fix:** source `get_herd_status`/depth reports from the nightly persisted `frozenFraction` (`livestock-tick.ts:185,999`); add `frozenWaterFraction`, `drinkableWaterL`, `waterDaysRemaining`, `thirstyHeads`, `worstThirst` to the `herds` view (`observe.ts:708-719`); replace the `+30` recharge with a catalog/priced water flow and test an unwatered herd's decline.

## F-07 — Medium — freeze alerts are late, narrow, and unactionable

- **Evidence:** `waterOpsAlerts` scans only `ops.troughChecks.slice(-3)` (`src/farmbench/engine/water-operations.ts:433`), `checkStockWater` stores only the last 24 (`:275`), and the tool `status` returns the last three (`src/farmbench/tools/registry/water-operations.ts:143`). Alert payloads have no `enablingTool` (`:434-440`); `RESERVE_ALERT` names only `manage_livestock` (`src/farmbench/tools/registry/foundation.ts:288-290`). No alert calls `dailyMortality` (`src/farmbench/engine/livestock-reserves.ts:188-263`) to project head loss. [[lat.md/tools#Observations]]
- **Effect:** no freeze trend, no triage by impending loss, and no actionable next step; after F-01's heater the alert falsely clears.
- **Fix:** add `enablingTool`, `herdId`, `frozenFraction`, `projectedHeadLoss` to each alert; track bounded `frozenDays` in `WaterOpsState` with a cap in `invariants-extra.ts:905-910`; escalate severity with cumulative days; read the shared effective heater flag.

## F-08 — Medium — freeze curve is uncalibrated

- **Evidence:** `waterFreezeFraction` hard-codes 0/−5/−15 °C and 0.25/0.75/1 (`src/farmbench/engine/livestock-reserves.ts:94-104`) and its header declares values provisional and tagged in the husbandry realism catalog (`:5-8`). No `CALIBRATION_BANDS` entry or `calibrated-livestock.ts` curve covers water freezing; `calibrated-weather.ts:286-293` calibrates an early-freeze *event*, not drinkable share. [[lat.md/validity#Calibration and performance]]
- **Effect:** reserve days and mortality cannot be trusted against a published band, and no gate catches a drift.
- **Fix:** move the curve into `calibrated-livestock.ts`, register a band in `src/farmbench/validity/calibration.ts#CALIBRATION_BANDS`, and assert it in `scripts/calibration-report.ts`.

## F-09 — Critical — no profitable fixed seed and no freeze scenario

- **Evidence:** `docs/reference/scripted-year-baseline.json` records profitCents −5,634,594 / −5,100,325 / −4,928,778 on seeds 1/2/3, all `profitable:false`, one harvested crop lot, driver `scripted_farm_year` with no water/heater actions. `LIFECYCLE_DRIVERS` (`src/farmbench/runner/lifecycle-drivers.ts:61-157`) has no water driver; `src/farmbench/runner/scenario-library.ts:259` has only a generic `Hard winter` pack. `scripts/check-reference-year.ts` enforces no profitability floor ([[lat.md/validity-evidence#Baselines]]).
- **Effect:** there is no score band in which a freeze-resilient strategy can be shown to win.
- **Fix:** add a `stock_water_freeze_response` driver with `DRIVER_BANDS` and a heated-vs-unheated counterfactual on seeds 1–3; enforce a published profitability floor after calibration; rebalance fixed draw/rent/yields with external data rather than arbitrary constants.

## F-10 — Critical — thirst mortality is largely cosmetic to NAV

- **Evidence:** `computeDetailedNav`'s livestock bucket sums `herd.valueCents` (`src/farmbench/engine/scoring.ts:195-197,256,272`), but `updateLivestock` reduces `head` without touching `valueCents` (`src/farmbench/engine/livestock.ts:234-237`; no `valueCents` write in `src/farmbench/engine/livestock-tick.ts`). Only explicit cull/sell paths scale value by head (`src/farmbench/tools/livestock/registry-livestock-depth.ts:357-360,509-512`). `scoring.ts` has no `waterOps`/heater bucket; heater spend posts only a `repairs` debit (`src/farmbench/engine/water-operations.ts:233-239`).
- **Effect:** a herd that loses half its head to thirst keeps the same NAV; only lost `productUnits` (if collected and sold) can move cash. Heater planning is pure cost in the score.
- **Fix:** scale `herd.valueCents` by `head / priorHead` inside `updateLivestock`, or reprice the livestock bucket as `valueCentsPerHead * head`; add an invariant for non-negative monotone value; add a heater/avoided-loss reconciliation to `buildRunNavAudit`; assert a positive NAV delta for the heated arm in F-09's driver.

## Recommended fix order

1. **F-01, F-02** — make the exposed heater mutate the flag the tick reads and expose the effective argument; without these the persona's edge does not exist.
2. **F-04, F-05** — make paddock heat controllable and unify the two "heated" assumptions so rotation and drinking water agree.
3. **F-03, F-06, F-07** — surface frozen share, reserve cover, thirst tiers and actionable forecast alerts before the loss; remove the free-water mask.
4. **F-08** — calibrate and publish the freeze curve so the above numbers are trustworthy.
5. **F-10, F-09** — price mortality into NAV and publish a profitable, freeze-aware driver/counterfactual; verify on `--seed 1` once runtime probes are available.
