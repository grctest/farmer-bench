# Findings and fixes — ambient-humidity aeration

Verdict **READY-WITH-GAPS**: weather-derived aeration is live and priced, but a dry-bean batch is
unavoidably heat-docked at the default dryer air, and aeration writes ambient air into the grain
temperature the risk and sale-grade gates read.

This is a static re-audit of current `src/`: docs, source and the previous report were read; **no
runtime probe was run** (no tests, no check chain, no season simulation). No Critical finding was
identified; the highest are two High issues (`AHA-01`, `AHA-08`).

## Previous-finding dispositions

| Prior id | Title (abridged) | Disposition now | Evidence |
|---|---|---|---|
| `AHA-01` (= report `F1`) | Heat-damage dockage unreachable in the live path | **Still present, corrected** | `drying.ts:1920-1928` still has no writer; but `cropHeatDamageShare` at the 60 C fallback docks dry beans against 35 C (`:1956-1977`, `storage.ts:1257-1271`). See open `AHA-01`. |
| `AHA-02` (= report `F3`+`F4`) | Generic provisional equilibrium; aeration can wet grain unguarded | **Still present** | `drying.ts:1191-1206` is crop-blind; `:2188-2227` keeps quantity/value on rewet. See `AHA-02`. |
| `AHA-03` (= report `F5`) | Paired profit lens is a lot-value proxy | **Partially resolved** | The "no lens" claim is stale: `ambient-humidity-aeration-farmer` now exists (`lifecycle-drivers-environmental.ts:1114-1120`). It is still a hand-authored lot-value patch (`:593-608`), not an aeration run, and is not marked `proxy`. See `AHA-03`. |
| `AHA-04` (= report `F2`) | Engine aeration boundary accepts caller air and fan cost | **Still present** | `drying.ts:2129-2136`, `:2157-2186`, `:2197`. See `AHA-04`. |
| `AHA-05` | Stale aeration equilibrium suppresses mycotoxin risk | **Still present** | `storage-logistics.ts:104`; `drying.ts:1285-1287`, `:1347-1354`. See `AHA-05`. |
| `AHA-06` | Aeration air is daily-mean weather with no timing window | **Still present** | `storage-logistics.ts:282-316`; `weather.ts:104-120`. See `AHA-06`. |
| `AHA-07` | `estimateDrying` and the live batch use different dryer capacity | **Still present** | `drying.ts:480-482` vs `:1124-1133`; `storage.ts:1452-1478`. See `AHA-07`. |

## Resolved since previous audit

- **`F5`'s narrow claim ("no paired aeration lens") is resolved.** A named
  `ambient-humidity-aeration-farmer` lane is now in `COUNTERFACTUAL_SPECS` and exported through
  `COUNTERFACTUAL_LENSES` (`lifecycle-drivers-environmental.ts:1114-1120`, `:1613-1624`). The deeper
  concern survives as open `AHA-03`: the lane prices a hand-picked lot-value difference and never
  exercises aeration.
- **The prompt's "evening moisture hint" is partially verified.** An evening block now names
  standing drying rules (`prompt.ts:639-642`) and a general moisture/equilibrium advisory exists at
  `prompt.ts:659`; neither is aeration-specific or tied to evening humidity.
- No other previous finding is fully resolved: `AHA-01`, `AHA-02`, `AHA-04`, `AHA-05`, `AHA-06`
  and `AHA-07` remain open in some form (`AHA-03` is the partial above).

## Open findings (severity-ranked)

### AHA-01 [High] No dryer setpoint writer; dry beans are always heat-docked at the 60 C fallback

- **Where:** `src/farmbench/engine/drying.ts#effectiveDryingAirTempC` (`:1920-1928`) reads
  `state.dryer.airTemperatureC`; `planDryerBatch` (`:1095-1188`) prices heat through
  `cropHeatDamageShare` (`:1956-1977`) against `maxDryingAirTempCForCrop` (`:1908-1912`); the batch
  applies it in `src/farmbench/tools/registry/storage.ts` (`:1256-1271`, `:1344-1359`) and the Night
  controller in `src/farmbench/engine/automation-effects.ts#autoGrainDrying` (`:834-837`, `:849-855`,
  `:942-947`).
- **Why:** no code writes `dryer.airTemperatureC` (grep: only readers at `automation-effects.ts:834`
  and `src/_elysia/app/src/sessions/observation.ts:4187`, plus the validator
  `invariants-extra.ts:1248-1251`). With no setting the fallback is exactly 60 C
  (`drying.ts:1893`, `:1925`), so heat damage for the 60 C crops can never fire. For dry beans the
  same 60 C is 25 C above the 35 C ceiling (`:1902`), so every bean batch is docked and stamped
  `heat_damaged` with **no action to lower the temperature**. The Night note omits the heat share.
  The invariant band (-50..150) also disagrees with the 0..120 clamp.
- **Fix:** add `manage_storage action=set_drying_temp` writing a validated setpoint on the persisted
  dryer, gated by `maxDryingAirTempCForCrop(lot.productId)`; default the persisted temperature to
  the crop ceiling, refuse or loudly warn above it, publish `heatDamageShare`/`maxDryingAirTempC`
  in the Night note, and align the invariant band with `effectiveDryingAirTempC`.
- **Evidence:** source-verified.

### AHA-08 [High] Aeration persists ambient air as grain temperature/humidity, corrupting the risk and sale-grade authority

- **Where:** `src/farmbench/engine/storage-logistics.ts#withAerationMetadata` (`:90-111`, writes at
  `:105-106`); consumed by `src/farmbench/engine/food-safety.ts#lotBinTemperatureC` (`:323-333`) →
  `src/farmbench/engine/drying.ts#ownMycotoxinRiskIndexForCoStorage` (`:1561-1575`) →
  `effectiveGradeForLot` (`:1382-1472`), and reported by
  `src/farmbench/tools/registry/observability.ts#getStorageStatus` (`:277-302`, basis `:378-384`).
- **Why:** aeration overwrites `grainTemperatureC`/`grainHumidityPct` with the day's air, clobbering
  any prior reading. `lotBinTemperatureC` treats `grainTemperatureC` as the bin temperature, and
  `mycotoxinRiskIndex` uses `warmth = max(0, T−10)` (`drying.ts:1355-1356`), so aerating on a
  ≤10 °C day zeroes the warmth term for a wet lot and can clear the sample-grade gate at sale.
  `get_storage_status` then labels the air value `grainTemperatureSource: 'lot_reading'` while its
  basis says "never air temperature" (`observability.ts:383-384`). `bin_entry`/`get_bin_safety_status`
  read the same fields as grain atmosphere (`bin-entry.ts:216-230`, `infrastructure.ts:567-576`).
- **Fix:** persist aeration air in a separate record (`lastAerationAir: {temperatureC, humidityPct,
  day}`), never write `grainTemperatureC`/`grainHumidityPct` from aeration, give grain temperature
  its own sensor/provisional source, and add an invariant that aeration metadata cannot change the
  bin-temperature fields.
- **Evidence:** source-verified.

### AHA-02 [Medium] Crop-blind EMC and unguarded rewetting (two facets of one finding)

- **Where:** `src/farmbench/engine/drying.ts#aerationEquilibriumMoisturePct` (`:1191-1206`),
  `#aeratedMoisturePct` (`:1209-1228`), `#aerateGrainLot` (`:2188-2227`),
  `#clearWetClockIfDry` (`:435-456`); `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks`
  (`:796-846`).
- **Why:** (a) one linear formula serves every crop and `grain-handling.json` has no equilibrium
  fields, so dry bean, corn and oilseed share an isotherm. (b) On rewet, quantity and value are left
  unchanged: the dry-matter identity breaks silently, no wet-holding clock starts (the clock is
  only ever cleared or advanced), and the result carries no direction warning. The fan cost is
  still charged.
- **Fix:** use a per-crop sorption isotherm (catalog table or ASABE EMC); on rewet either revalue
  quantity symmetrically or refuse; stamp a wet-holding clock when the lot lands above its catalog
  safe moisture; publish `moistureDirection`/delta.
- **Evidence:** source-verified.

### AHA-03 [Medium] The paired aeration lens is a hand-authored lot-value proxy

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#lotLens` (`:593-608`),
  `COUNTERFACTUAL_SPECS` entry `ambient-humidity-aeration-farmer` (`:1114-1120`),
  `COUNTERFACTUAL_LENSES` (`:1613-1624`); committed
  `docs/reference/scripted-year-baseline.json` (`:880-888`).
- **Why:** the transform replaces one lot with `{valueCents: 110_000, grade: 'US No. 1'}` versus
  `{valueCents: 35_000, grade: 'sample'}`; it never calls `manage_storage aerate` or
  `aerateGrainLot`, and it is not marked `proxy: true` although the seam is a synthetic value
  difference. The committed artifact records exactly the hand-picked `deltaCents: 75000`. It cannot
  demonstrate that weather-aware aeration outperforms.
- **Fix:** mark it `proxy: true` now, and add a paired lane that runs the real aeration tool over a
  multi-week window with a damp opening lot and NAV/moisture/fan-cost metrics.
- **Evidence:** source-verified + committed-artifact.

### AHA-04 [Medium] `aerateGrainLot` trusts caller air, exchange rate and fan cost at the engine boundary

- **Where:** `src/farmbench/engine/drying.ts#AerateGrainInput` (`:2129-2136`),
  `#aerateGrainLot` (`:2157-2186`, fan charge `:2197`); the only current caller is
  `src/farmbench/tools/registry/storage.ts#aerateStorage` (`:1705-1749`).
- **Why:** the tool derives air from weather and passes the engine rate, but any direct engine caller
  (or future tool) can pass favourable air, a cheap fan or a caller RH. The engine cap only limits
  the exchange rate, not the air or the price.
- **Fix:** resolve air, RH and fan cost from state/seed/clock inside the engine helper (or require a
  provenance token from `storageAirForDay`), so the boundary cannot be fed invented weather.
- **Evidence:** source-verified.

### AHA-05 [Medium] A stale aeration equilibrium keeps suppressing mycotoxin risk

- **Where:** `src/farmbench/engine/storage-logistics.ts#withAerationMetadata` (`:104`);
  `src/farmbench/engine/drying.ts#mycotoxinRiskContextForLot` (`:1272-1292`) and
  `#mycotoxinRiskIndex` (`:1347-1354`); `src/farmbench/engine/crop-haul.ts` (`:594-609`).
- **Why:** the equilibrium is persisted even when the lot barely moved, never expires, and caps effective
  moisture at `min(moisture, equilibrium)`. A short aeration in a dry spell keeps under-pricing mould
  risk for the rest of the season and travels with the lot on haul.
- **Fix:** stamp the target with day, crop and air used; expire after a bounded window or on a
  moisture/temperature change; only cap when the lot actually approached it.
- **Evidence:** source-verified.

### AHA-07 [Medium] `estimateDrying` and the live batch use different dryer capacity

- **Where:** `src/farmbench/engine/drying.ts#estimateDrying` (`:460-509`, hours at `:480-482`) versus
  `#planDryerBatch` (`:1095-1188`, hours at `:1124-1133`); `src/farmbench/tools/registry/storage.ts#dryBatch`
  (`:1234`, `:1257-1264`, result `:1452-1478`).
- **Why:** the estimate always assumes 500 bu/h; the live plan uses the persisted dryer capacity. The
  `dry_batch` result spreads the estimate and the plan into one object, so two different
  `dryingHours` can be published, and the heat share uses the plan's hours.
- **Fix:** pass the resolved capacity into `estimateDrying` (or stop returning its `dryingHours`
  beside the plan's), so one authority owns batch hours.
- **Evidence:** source-verified.

### AHA-09 [Medium] `get_storage_status` bypasses the regime-aware weather resolver

- **Where:** `src/farmbench/tools/registry/observability.ts#getStorageStatus` (`:254-270`) versus
  `src/farmbench/engine/observe-views.ts#buildObservationContext` (`:4494-4507`),
  `src/farmbench/tools/registry/storage.ts#storageWeather` (`:408-434`) and
  `src/farmbench/engine/weather.ts#weatherForStateRead` (`:2125-2163`).
- **Why:** `get_storage_status` calls raw `dailyWeather(seed, day)` (normal regime, no heat-dome
  uplift), while the observation and aeration use `weatherForRunDay`/`weatherForStateRead`, which
  resolve the year's regime (and the observation's field agronomy passes persisted hazard events,
  `agronomy.ts:1272`). The displayed equilibrium can therefore disagree with the applied one, and
  no `airSource` is published.
- **Fix:** resolve through `weatherForStateRead({seed, climate, yearIndex, day, events, tick})` and
  publish the source.
- **Evidence:** source-verified.

### AHA-10 [Medium] Aeration has no structure, fan, time or grain-unit gate

- **Where:** `src/farmbench/engine/drying.ts#aerateGrainLot` (`:2138-2284`; lot checks
  `:2149-2156`, caps `:2173-2182`); `src/farmbench/tools/registry/storage.ts#aerateStorage`
  (`:1705-1749`).
- **Why:** any lot with a numeric moisture can be aerated, regardless of storage structure, fan
  asset or handling class; 24 fan-hours apply instantly with no clock advance, so repeated calls in
  one phase can fully equilibrate a bin for fan cash only. `bushelOnlyLotBlock` only refuses flower
  bunches (`market-sale-paths.ts:287-308`), unlike `dryGrainLot`, which refuses non-bushel lots
  (`drying.ts:805-807`). A hay lot in kg or a root lot in cwt can be repriced by bushel dry-matter
  math.
- **Fix:** require a stored structure and a serviced aeration fan, cap fan-hours per day/phase (or
  advance the clock), and require a bushel grain/oilseed handling profile.
- **Evidence:** source-verified.

### AHA-11 [Medium] Aeration silently proceeds on invented air when weather resolution fails

- **Where:** `src/farmbench/tools/registry/storage.ts#storageWeather` (`:408-434`) and
  `#aerateStorage` (`:1711`, `:1743`); `src/farmbench/engine/storage-logistics.ts#storageAirForDay`
  (`:282-316`).
- **Why:** every resolution error is swallowed and the fan runs on 20 °C / 65% with only
  `airSource: 'default'`. There is no refusal or actionable warning, and `get_storage_status` uses
  the same silent 20/65 fallback without even a source label.
- **Fix:** refuse aeration when air cannot be resolved, or return a warning plus an enabling tool;
  never let an invented 65% RH drive a fan.
- **Evidence:** source-verified.

### AHA-12 [Medium] Aeration exchange rate and fan cost are uncalibrated, unregistered and undisclosed

- **Where:** `src/farmbench/engine/drying.ts#AERATION_EXCHANGE_RATE_PER_HOUR` (`:607`) and
  `AERATION_MAX_AIRFLOW_HOURS_PER_CALL` (`:598`); `src/farmbench/tools/registry/storage.ts`
  `AERATION_FAN_COST_CENTS_PER_HOUR` (`:269`); `src/farmbench/engine/calibrated-livestock.ts#CALIBRATED_MACHINERY`
  (`:663-673`); `src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER`.
- **Why:** the exchange rate gives ~91% approach per 24 h call, the fan rate is private to the handler,
  and neither appears in a calibration or provisional register. With no clock cost, aeration is far
  cheaper and faster than the dryer, so the "moisture-smart" decision collapses to "aerate whenever
  EMC < moisture".
- **Fix:** register both as provisional (with provenance), publish the rates in the tool result, and
  calibrate the fan/exchange pair against a real aeration front.
- **Evidence:** source-verified.

### AHA-06 [Low] Aeration air is daily-mean weather with no evening/night window

- **Where:** `src/farmbench/engine/storage-logistics.ts#storageAirForDay` (`:282-316`);
  `src/farmbench/engine/weather.ts#DailyWeather` (`:104-120`), `#relativeHumidityForDay`
  (`:517-548`); `src/farmbench/providers/prompt.ts` (`:639-642`, `:659`).
- **Why:** the daily mean of `tMinC`/`tMaxC` and one daily RH cannot distinguish a cool humid night
  from a hot dry afternoon, which is the whole decision. The evening hint is about Night drying
  rules and the moisture advisory is not phase-gated.
- **Fix:** add at least a morning/evening split (or use night `tMinC` and a night RH) and surface it
  in the aeration result and the evening prompt.
- **Evidence:** source-verified.

### AHA-13 [Low] Engine RH default (50%) disagrees with the published neutral (65%)

- **Where:** `src/farmbench/engine/drying.ts#aerateGrainLot` (`:2183`);
  `src/farmbench/engine/weather.ts#NEUTRAL_RELATIVE_HUMIDITY_PCT` (`:138`);
  `src/farmbench/engine/storage-logistics.ts#NEUTRAL_STORAGE_HUMIDITY_PCT` (`:12`).
- **Why:** a direct engine caller that omits RH gets EMC 13% at 20 °C (a drying bias) instead of the
  neutral 15.7%, so the default silently favours drying.
- **Fix:** use the shared neutral constant or require RH explicitly.
- **Evidence:** source-verified.

### AHA-14 [Low] Aeration metadata is write-only; no cooldown or history

- **Where:** `src/farmbench/engine/storage-logistics.ts#withAerationMetadata` (`:102-103`);
  `src/farmbench/tools/registry/observability.ts#getStorageStatus` (`:277-302`);
  `src/farmbench/engine/drying.ts#aerateGrainLot`.
- **Why:** `lastAeratedDay`/`lastAeratedYearIndex` are written but read nowhere in `src/` (grep);
  there is no cooldown, no aeration history and no per-lot readout, so the agent cannot see or plan
  around prior runs.
- **Fix:** publish them in `get_storage_status` and gate/price repeated aeration on the same day.
- **Evidence:** source-verified.

### AHA-15 [Low] Dead or duplicate humidity authority and dead exports

- **Where:** `src/farmbench/engine/harvest-moisture.ts#resolveAerationHumidity` (`:323-357`);
  `src/farmbench/tools/registry/infrastructure.ts#dryingHeatShare` (`:117-127`);
  `src/farmbench/engine/drying.ts#storageValueCents` (`:2079-2127`).
- **Why:** `resolveAerationHumidity` has no caller (grep) and implements the opposite policy to the
  live path (caller RH wins, while `storageAirForDay` ignores caller RH,
  `storage-logistics.ts:304-306`); `dryingHeatShare` and `storageValueCents` also have no `src/`
  caller. Two humidity policies in one codebase invite a future caller to pick the wrong one.
- **Fix:** delete the dead helpers or make one policy authoritative and route the live path through
  it.
- **Evidence:** source-verified.

### AHA-16 [Low] `manage_storage` discoverability and a silently ignored air key

- **Where:** `src/farmbench/tools/registry/storage.ts` description (`:2352-2353`), dispatch
  (`:2356-2403`), invalid-action reply (`:2107-2121`), ignored-key list (`:1726-1731`);
  `src/farmbench/engine/storage-logistics.ts#STORAGE_AIR_OVERRIDE_KEYS` (`:121-129`);
  `src/farmbench/tools/input-schema-fallbacks.json` (`manage_storage` keys).
- **Why:** the description does not name aeration, drying or refuelling; the invalid-action `allowed`
  list omits `refuel_dryer`, `hold_flowers`, `protect_clamp`, `bait`, `bin_prep_status` and
  `assign_bin_observer`; and the declared `temperatureC` key is silently ignored on `aerate`
  (aerateStorage echoes only four air keys although `storageAirForDay` treats `temperatureC` as an
  ignored override). No aeration alert or enabling tool exists in `observe-alerts.ts`.
- **Fix:** enumerate the actions in the description and the error, echo the full
  `STORAGE_AIR_OVERRIDE_KEYS` set, and add a storage alert that points at `manage_storage` when
  equilibrium is below a lot's moisture.
- **Evidence:** source-verified.
