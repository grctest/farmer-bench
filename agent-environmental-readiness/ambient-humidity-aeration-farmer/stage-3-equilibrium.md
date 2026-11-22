# Stage 3 — Equilibrium

The equilibrium helpers exist and genuinely move grain moisture toward a target, but they are pure functions called only from one mutation path with caller-supplied inputs. There is no nightly "weather moves stored grain toward EMC" simulation, the target curve is provisional, and the weather-aware variant lives only in tests.

## What works

- `aerationEquilibriumMoisturePct` (`src/farmbench/engine/drying.ts#aerationEquilibriumMoisturePct:371-386`) returns a bounded 4–35 % estimate from air temperature and RH: `4 + RH*0.18 + (20 − T)*0.02` (`:383-385`). It is a real function with input validation, not a stub.
- `aeratedMoisturePct` (`drying.ts#aeratedMoisturePct:389-408`) is an exponential relaxation `EMC + (current − EMC) * exp(−rate*hours)` (`:403-407`) — genuine continuous movement toward equilibrium, not a binary set.
- `aerateGrainLot` connects them to real state: it resolves the EMC (`drying.ts:618-622`), rounds the relaxed moisture to 0.1 % (`:623-631`), debits `utilities` / credits `cash` for fan cost (`:638-646`), writes the new `moisturePct` and regrades the lot with `grainGradeAfterDrying` (`:648-665`), and returns a data record with previous/new moisture, EMC, RH, air temperature, airflow hours and fan cost (`:666-675`). Real state mutation and real cash settlement — this is not a notice-only tool. [[lat.md/crop-operations#Hauling and storage]]
- The `aerate` action of `manage_storage` reaches it (`src/farmbench/tools/registry/storage.ts:640-660`) and is phase-available M/A/E, so a dispatcher-driven agent can call it. [[lat.md/tool-catalog#Tool catalog#Markets and logistics]]

## What is broken or missing for an AI agent

- **Weather does not feed the equilibrium.** The only callers of the two helpers are inside `aerateGrainLot` (`drying.ts:619,625`). The inputs come from `manage_storage` tool args defaulting to 20 °C / 50 % RH / 24 h / rate 0.1 (`storage.ts:645-649`). No code calls `weatherForRunDay` or `relativeHumidityForDay` to set them (stage 2). Grain moisture stays exactly where the agent left it unless the agent explicitly calls `aerate` with its own numbers.
- **The EMC curve is provisional, not calibrated.** The linear formula at `drying.ts:383-385` is labelled "Provisional equilibrium moisture content" (`drying.ts:370`). At the tool defaults (20 °C, 50 %) it always targets 13 %; a hot humid day (30 °C, 90 %) targets 20 %, a cold dry day (0 °C, 30 %) targets 8.6 %. There is no commodity-specific isotherm, no `CALIBRATED_DRYDOWN`-backed target, and no catalog provenance — [[lat.md/crop-operations#Valuation and moisture]] describes calibrated EMC tracking (`CALIBRATED_DRYDOWN`, `soybeanEmcMoisturePct`) that is not used here.
- **The relaxation is caller-controlled and unbounded in practice.** `airflowHours` may be up to 168 (`drying.ts:606`), `exchangeRatePerHour` up to 1 (`:609-610`), and the tool defaults 24 h × 0.1 → ~91 % of the way to EMC in a single call. There is no fan-power constraint, no per-day airflow budget, no grain-temperature lag and no nightly automatic pass. A single tool call can do a season's worth of equilibration.
- **Aeration does not reprice the lot.** `dryGrainLot` recomputes `valueCents` at the pre-dry unit price (`drying.ts:240-247`); `aerateGrainLot` changes `moisturePct` and `grade` but leaves `valueCents` untouched (`:651-659`). At sale the settled value still reflects the old moisture/grade; only the separate mycotoxin path (stage 6) reacts. [[lat.md/crop-operations#Valuation and moisture]]
- **No aeration state is persisted or observable.** There is no `aerationHours`, `lastAeratedDay` or `equilibriumTarget` field on `InventoryLotState`; the agent cannot tell whether a bin was aerated yesterday or what target was used. `FieldObservation` has no corresponding fields (stage 1).
- **The nightly dryer automation is a different, non-EMC path.** `autoGrainDrying` (`src/farmbench/engine/automation-effects.ts#autoGrainDrying:365-442`, dispatched at `:464-465`) moves every wet bu lot 0.5 points toward a fixed 15 % per night and charges 1 ¢/bu-point energy; it never uses weather or EMC and never regrades. It requires a purchased, serviced, powered `grain_dryer_controller` asset, so an owner-only crop farm never sees it.

## How to fix

- Add a weather→EMC seam: a function that takes `DailyWeather` plus a lot and returns the EMC and a bounded per-night moisture delta, then call it from a night TickSystem (added through `src/farmbench/engine/systems.ts#createStandardSystems` and `CANONICAL_SYSTEM_ORDER`) so stored grain drifts toward EMC even without an explicit tool call. Keep `aerateGrainLot` as the explicit forced-air action but default its `airTemperatureC`/`relativeHumidityPct` from the current day's weather (stage 2 fix).
- Replace or calibrate the linear EMC with the documented commodity isotherms (`CALIBRATED_DRYDOWN` / `soybeanEmcMoisturePct`, `src/farmbench/engine/calibrated-weather.ts`) and a catalog-backed fan airflow/exchange rate; bound `airflowHours` to a per-day or per-phase allowance.
- Persist `lastAeratedDay`, `aerationHours`, `equilibriumTargetPct` on the lot and echo them through `get_inventory` and `buildObservation`; reprice `valueCents` in `aerateGrainLot` exactly as `dryGrainLot` does.
- Make `autoGrainDrying` call the same EMC helper and `grainGradeAfterDrying` so the automated and manual paths cannot disagree. Add a seeded counterfactual asserting that an aerated lot ends the season at a different moisture and grade than an otherwise identical unaerated lot.

## Evidence

Source-verified: `drying.ts:370-408,586-677,240-248,651-659`; `storage.ts:640-660`; `automation-effects.ts:301-308,365-442,464-465`; `harvest-moisture.ts` calibrated references in [[lat.md/crop-operations#Valuation and moisture]]; `observe.ts:173-190`. Runtime probe unavailable (environment EIO), see folder README.
