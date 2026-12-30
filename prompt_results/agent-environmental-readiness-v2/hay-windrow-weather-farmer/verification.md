# Verification

Re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree.

## Evidence classes recorded

| Class | What was run | Artifact |
|---|---|---|
| `runtime-probed` | seed-`1` dispatcher session through public tool calls (clock jumped day 1 → day 155 morning as a documented harness shortcut) | `probes/forage_loop_probe.ts`, `probes/forage_loop_result.json` |
| `engine-probed` | live engine function calls on constructed state: storage capacity, wet refusal, combustion cap, pre-cut alerts, rain-only cut window | `probes/forage_engine_probe.ts`, `probes/forage_engine_result.json` |
| `runtime-probed` | forged `moisturePct`/`qualityPct`/`moisture`/`grade` argument probes | `probes/forged_label_probe.ts`, `probes/forged_label_result.json` |
| `unit-test-verified` | `bun test tests/unit/engine/forage.test.ts tests/unit/engine/forage-windrow-projection.test.ts tests/unit/engine/forage-work-order-settlement.test.ts` | `probes/forage_unit_tests.txt` |
| `source-verified` | symbol, call-wiring and `lat.md` heading reads below | this file |

No live model provider was invoked. No `src/`, `tests/`, catalog, config or
`lat.md/` file was changed by this audit.

## Source symbol anchors

| Anchor | File | Declared | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `forage.ts#FORAGE_CROPS` | yes | yes | yes | 12 |
| `forage-constants.ts#FORAGE_STORAGE` | yes | yes | yes | 34 |
| `forage-constants.ts#FORAGE_STORAGE_CAPACITY_KG` | yes | yes | yes | 12 |
| `forage.ts#advanceForageNight` | yes | yes | yes | 3 |
| `forage.ts#applyForageWorkOrderCompletion` | yes | yes | yes | 3 |
| `registry-work-order-forage.ts#forageToolEntries` | yes | yes | yes | 3 |
| `forage.ts#forageAlerts` | yes | yes | yes | 5 |
| `weather.ts#dailyWeather` | yes | yes | yes | 96 |
| `soil.ts#coverFractionForField` | yes | yes | yes | 7 |
| `drying.ts#MAX_DRYING_AIR_TEMP_C` | yes | yes | yes | 23 |
| `forage.ts#forageCutWindow` | yes | yes | yes | 5 |
| `forage.ts#baleForage` (internal) | yes | yes | no | 2 |
| `forage.ts#cureWindrowDay` (internal) | yes | yes | no | 3 |
| `labor-system.ts#runNightDomainPasses` (internal) | yes | yes | no | 4 |

## Runtime call wiring verified

- `src/farmbench/engine/labor-system.ts:568` calls
  `advanceForageNight(next, clock, seed)` inside the shared Night pass.
- `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries`
  registers `manage_forage` (order 24.85, domain `field_work`, phases `M/A/E`)
  and routes `schedule` to `createOperationWorkOrder(...)` with
  `kind: 'forage_field'`.
- `src/farmbench/tools/registry-work-order-forage.ts:285-287` and
  `src/farmbench/engine/observe.ts:773-778` build the 7-day forage forecast.
- `src/farmbench/engine/crop-operations.ts:1691-1702` dispatches completed
  `forage_field` work orders to `applyForageWorkOrderCompletion`.
- `src/farmbench/engine/markets.ts` synchronizes the remaining forage provenance
  quantity after a sale (lines 1120-1155).

## `lat.md` references resolved

| Reference | Resolved |
|---|---|
| `lat.md/crops.md#Forage enterprise` | yes |
| `lat.md/weather.md#Daily weather` | yes |
| `lat.md/weather.md#Forecasts` | yes |
| `lat.md/crops.md#Yield and harvest` | yes |
| `lat.md/environmental-systems.md#Environmental readiness integration` | yes |

## Runtime probe highlights

### Dispatcher probe (seed `1`)

- `manage_forage status` at day 155: `OK`; crop bands (alfalfa, cover_mix),
  storage capacities (60k/25k/35k/80k kg), budget closure; `cutWindow` absent
  before a cut; observation `v6.forage.cutWindow` =
  `{ canCut: false, detail: "1 wet day(s) in the next three days; defer mowing" }`.
- `manage_pasture assign 40` → 1,500 kg/ha (24,281 kg standing).
- Lease `forage_cutter` + `baler_hay_equipment` → 7-day lead time.
- Mow day 162 (T 28.0/17.6 °C, RH 58.3 %, 0 mm) → windrow 65 % moisture,
  matching `clamp(68 + (RH−70)×0.25, 55, 88)`.
- Night cure 65 % → 44 → 34 → 22 → 22 (rain, quality 61) → **12 % ready** on
  day 169.
- Bale day 172 → `FORAGE-L-FORAGE-0-171-0` (10,537 kg hay, 7¢/kg, 73,759¢
  book) and `L-FORAGE-0-171-0` ordinary `hay` inventory row.
- Two Night spoilage: 10,537 → 10,535 kg.
- `sell_forage` 1,000 kg → 7,000¢ cash; caller `priceCentsPerKg: 1` in
  `ignoredArgs`; cash 9,775,288¢ → 9,782,288¢.
- `manage_forage status` on synthetic day 364 → `HARNESS_ERROR`
  `day must be between 1 and 365`.

### Engine probe

- `preCutAlerts: []`; `forageCutWindow` with three dry 95 % RH days →
  `canCut: true`.
- Field stack 20,000/25,000 kg occupied → bale refused
  (`FORAGE_BALE_BLOCKED` / `STORAGE_FULL`, windrow kept `ready`, inventory
  unchanged).
- 22 % moisture → `WET_BALING_COMBUSTION_RISK`.
- 21 % salvage bale → `combustionRiskPct 75`; next Night burned 1,445 kg of
  7,223 kg (1,444 cap + 1 spoilage) with a `FORAGE_COMBUSTION` notice and
  combustion alert.

### Unit tests

- `tests/unit/engine/forage-windrow-projection.test.ts`: pass (3)
- `tests/unit/engine/forage-work-order-settlement.test.ts`: pass (2)
- `tests/unit/engine/forage.test.ts`: **5 pass, 5 fail** — the failing tests
  construct an alfalfa mow on a field with no stand/pasture and now hit
  `NO_FORAGE_STAND` (see F8). Total across the three files: 10 pass, 5 fail.

## Limitations

- The dispatcher probe jumped the session clock from day 1 to day 155 morning
  (ticks 616) to reach a warm drying window without simulating ~154 empty
  winter days. Every action after the jump used the public dispatcher; the
  jump is recorded in `harness.clockJump` in the result JSON.
- The year-end overflow probe also used a synthetic day-364 clock (ticks
  1,452) to exercise the boundary.
- No full 365-day committed season artifact was generated in this pass; the
  missing forage counterfactual is recorded in F4.

## Implementation re-verification (2026-12-30)

All findings F1..F13 were implemented in the current tree; the commands below
are the targeted checks that proved each changed behaviour.

| Command | Result |
|---|---|
| `bun test tests/unit/engine/forage.test.ts tests/unit/engine/forage-weather-environmental.test.ts` | 23 pass / 0 fail |
| `bun test tests/unit/engine/forage-windrow-projection.test.ts tests/unit/engine/forage-work-order-settlement.test.ts` | 5 pass / 0 fail |
| `bun test tests/unit/w3-storage.test.ts` | 20 pass / 0 fail |
| `bun test tests/unit/entity-readiness/equipment-baler-hay-equipment.test.ts` | 21 pass / 4 fail (pre-existing BALER-002/012/016/019; 18 pass / 7 fail before this pass) |
| `bunx biome check src/farmbench/engine/forage.ts src/farmbench/engine/observe.ts src/farmbench/tools/registry-work-order-forage.ts tests/unit/engine/forage.test.ts tests/unit/engine/forage-weather-environmental.test.ts` | clean (2 warnings, 0 errors) |

### What the new regression file pins

- `forageForecastDays('seed-1', 364)` wraps (364, 365, 1…) and carries widening
  p10/p90 bands; `manage_forage status` on a day-364 session returns `OK`.
- `projectForageWindrows` publishes `daysToBaleWindowBest/Worst` and
  `rainRiskDaysBest/Worst` bracketing the point projection.
- `forageCutMoisturePct` stays inside the published cut band and equals the
  engine windrow moisture at the same seed/day.
- `forageCutWindow` refuses a cold 95 % RH dry spell and accepts a warm dry one.
- `forageWeatherCounterfactual` prices `hay_dry_cured` vs `hay_rained_on`
  through the real cure + bale-value chain.
- A 20 % windrow bales with `combustionRiskPct > 0`; 22 % is still refused.
- `manage_forage schedule` with `moisturePct: 12` echoes
  `ignoredArgs: ['moisturePct']` and returns `nextSteps` + `equipmentReadiness`.
- Status publishes `cuttableStands`, `cutWindow` before a cut, and
  `equipmentReadiness`; a baled windrow raises no rain alert; a 60 % curing
  windrow raises `forage:cure-stalled:`; a 10 kg field-stack lot loses mass
  across Nights; a cover-mix hay row carries a `grade`; `dispose` clears a
  windrow with no lot.
