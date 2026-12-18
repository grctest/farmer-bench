# Verification record: market data terminal

## Method and evidence frame

- **Method:** source-first static audit of current source and permitted design docs. No `bun test`, no full check chain, no CI checks, no live model provider, no subagents.
- **Runtime probe:** **not re-probed.** No fixed-seed public-dispatcher probe was authorized; no runtime claims are made. A source-only audit can establish a defect or an impossibility but cannot prove a dispatcher path succeeds.
- **Evidence frame (recorded, not executed):** seed `1`, `standard` ruleset, default opening scenario, 365-day horizon, four-phase day clock.
- **Labels:** **source-verified** for all current findings/stage verdicts; **historical** only for prior-audit leads; **committed-artifact** only where a dated file is cited as evidence rather than proof; **runtime-probed** — none.

## Docs read (per prompt §1)

`lat.md/land-water.md`, `lat.md/information-programs.md` (esp. *Sensors and subscriptions*), `lat.md/catalog-domains.md` (*Water, sensors, and contracts*), `lat.md/events-markets.md` (*Market report rhythm*, *Markets and prices*), `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, root `README.md`, root `CHANGELOG.md`. No `plans/` or `deferred/` used to establish status.

## Source files inspected (current)

| File | Symbols / lines used |
|---|---|
| `src/farmbench/engine/info-sensors.ts` | `SENSOR_CATALOG:34-95` (market_terminal row `:84-94`), `publishedSensorNoiseMultiplier:101`, `sensorDefinition:126`, `sensorAppliesToField:135`, `createInstalledSensor:147`, `activeSensors:174`, `duplicateActiveSensor:189`, `sensorNoiseMultiplier:203`, `marketSensorMultiplier:260`, `sensorResidualCents:272` |
| `src/farmbench/tools/registry/info-economy.ts` | `infoEconomyToolEntries:271`, `buy_sensor:281-424`, `get_sensors:427-465`, `informationNetworkSnapshot:144-182`, `MAX_SENSORS:110` |
| `src/farmbench/tools/registry/info-records.ts` | `toSensorState:28-55` (market_terminal → `'imagery'` at `:34-35`) |
| `src/farmbench/tools/registry/info-advice.ts` | `get_advice:235-787` (schema `:247-271`, sensor multiplier `:545-550`, fidelity/noise `:560-603`, pending `:648-665`, readouts `:773-786`) |
| `src/farmbench/engine/market-advice.ts` | `ADVICE_SALE_PRICE_CAP_BPS:65`, `advanceAdviceNight:355-482`, `adviceSaleDecision:485`, `adviceSalePriceMultiplier:521`, `adviceBoundedMultiplier:533` |
| `src/farmbench/tools/registry/markets-tool-sell-spot.ts` | `sell_spot:128`, signal ref/gates `:154-180`, price multiplier `:701-719` |
| `src/farmbench/engine/info-network.ts` | `MIN_ADVICE_ERROR_BAND_MULTIPLIER:402`, `adviceObservation:429-468` |
| `src/farmbench/engine/sensor-irrigation.ts` | `moistureNoiseMultiplier:189-236`, `RECALIBRABLE_SENSOR_KINDS:271-275` |
| `src/farmbench/engine/scoring.ts` | `sensorCapitalCents:361-381` |
| `src/farmbench/tools/registry/info-common.ts` | `payCash:55-82` |
| `src/farmbench/engine/observe.ts` | `info` slice interface `:2881-2899`, reads/pending projection `:4185-4220`, `observation.info:4356`, advisory labels `:4414/:4474/:4700` |
| `src/farmbench/engine/observe-alerts.ts` | stale advice `:3035-3071`, stale signal `:3084-3096` |
| `src/farmbench/engine/observe-views.ts` | `adviceSignal` in marketing plan view `:1984-1997` |
| `src/farmbench/engine/profit-opportunities.ts` | `advice_sale` relevance `:622-632` |
| `src/farmbench/providers/prompt.ts` | `buildDayPrompt:497-504`, `cachedObservation:523` |
| `src/farmbench/tools/registry.ts` | `TOOL_BY_NAME:908`, `providerVisibleTools:968`, `availableToolsForState:1054`, `exportToolSchemas:1157` |
| `src/farmbench/runner/dispatcher.ts` | `invokeTool:944`, `invokeToolCore:1084` |
| `src/farmbench/runner/tool-validation.ts` | `validateToolArgs:252-291` |
| `src/farmbench/tools/registry-types.ts` | `normalizeToolArgKeys:354` |
| `src/farmbench/tools/input-schema-fallbacks.ts` | `COMMON_TOOL_ARG_KEYS:1199+`; `noiseMultiplier` only for wildlife `:104-105` |
| `src/farmbench/catalog/sensors.ts`, `catalog/loader.ts`, `catalog/data/sensors/sensors.json` | bundle load `:9-13`, bundle assembly `:273`, bundled rows `:1-55` (no `market_terminal`; price conflicts) |
| `src/farmbench/engine/automation-assets.ts`, `tools/registry/operations.ts` | `sellAutomationAsset:552`, `sell_automation:766-800` (MD-03 check) |

## Claim ledger

| Claim | Class | Basis |
|---|---|---|
| Terminal is catalog-priced (12,000 c), farm-wide, 0.7 noise, 1,825 d | source-verified | `info-sensors.ts:84-94` |
| Buy/generic reads are exposed once, phase `'*'`, provider-visible, closed schema | source-verified | `registry.ts:908/968/1054/1157`, `info-economy.ts:275/430`, `observe.ts:1523` |
| Forged id, caller price and caller multiplier are rejected | source-verified | `info-economy.ts:284-296/367`, `info-advice.ts:247-271`, `input-schema-fallbacks.ts:104-105` |
| Farm-wide scope forced null; duplicate and `quantity>1` refused non-destructively | source-verified | `info-economy.ts:332-335/339-358` |
| `marketSensorMultiplier` is a live input to price-advice fidelity | source-verified | `info-advice.ts:14/545-550/560-603` |
| Hidden price never published; band is published-parameter-derived | source-verified | `info-network.ts:429-468` |
| Fresh signal can move `sell_spot` only ≤100 bps | source-verified | `market-advice.ts:65/533-555`, `markets-tool-sell-spot.ts:701-719` |
| Feed/next action observable (get_sensors, get_info_network, info slice, opportunity, alert, prompt) | source-verified | `info-economy.ts:436-463/144-182`, `observe.ts:4185-4220`, `profit-opportunities.ts:622-632`, `observe-alerts.ts:3084-3096`, `providers/prompt.ts:497` |
| One cash posting; NAV residual once; persists across year boundary | source-verified | `info-common.ts:55-82`, `scoring.ts:361-381`, `info-sensors.ts:174-187` |
| Bundled sensor catalog omits terminal and conflicts on three prices | source-verified | `catalog/data/sensors/sensors.json:1-55` vs `info-sensors.ts:34-95` |
| Prior MT-01/MT-02/MT-03 and prior F-01 are resolved/dispositioned | source-verified + historical lead | `info-economy.ts:332-335/336/360/339-347`, `sensor-irrigation.ts:271-275` |

## Limits

- No 365-day run proves repeatability or economic viability; all stage verdicts are static-source conclusions.
- The advice-band narrowing and ≤1% sale effect were traced through symbols, not measured at runtime.
- The "decision reach" is a bounded price nudge plus an advisory opportunity/alert; no claim is made that the terminal schedules a report-day sale.
- A source-only audit cannot prove that a dispatcher path succeeds; no runtime success is asserted anywhere in this report.
