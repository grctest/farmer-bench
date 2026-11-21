# Stage 3 — Cutting

Agent goal: `manage_forage` cut action / `beginForageCut`, work-order forage creation, weather gating and cut timing.

## Intended behavior (design intent)

`lat.md/crops.md#Forage enterprise` says `beginForageCut` "starts a cut from the seeded weather" and that work-order creation/settlement lives in `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries` and `src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion`. `lat.md/scheduler.md#Work orders`, `#Capacity`, `#Scheduling loop` and `lat.md/scheduler.md#Crew capacity caveat` describe binding a machine/operator or queuing work rather than charging an order that never runs. `lat.md/weather.md#Daily weather`, `#Forecasts` provide the seeded weather and outlooks.

## What works now (verified seed 1)

- `manage_forage {action:'schedule', operation:'mow_forage', fieldId:'F-001', cropId:'alfalfa', storageId:'barn'}` returns `OK` with a `proposed` work order carrying `effectData.kind: 'forage_field'` (`src/farmbench/tools/registry-work-order-forage.ts:43-67` → `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder:166`).
- `activate_work_order {id:'WO-001', machineId:'utility_tractor_75', operatorId:'W-owner'}` returns `OK`; the order reaches `status:'active'` and then `status:'complete'` after the next day, and `beginForageCut` mints a windrow (`cutDay: 1`, moisture 71, quality 92, rainHits 0). This closes v2 S1 at the activation level.
- `beginForageCut` reads `dailyWeather(seed, clock.day)` to seed initial moisture (`src/farmbench/engine/forage.ts:223-227`) and clears the field's `forageKgHa` when present (`:238-250`).
- **S4 FIXED:** the duplicate crop-settlement pass now early-returns for forage: `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion:1172-1174` (`if (effectData.kind === 'forage_field') return state;`). The correct handler is `src/farmbench/engine/crop-operations.ts:910-913` → `src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion:508-561`. The seed-1 probe produced zero `CROP_SETTLEMENT_FAILED` notices, and both mow and bale orders reached `complete`.
- **F2 (capability realism):** `EQUIPMENT_OPERATIONS` now includes `mow_forage`/`rake_forage`/`bale_forage` (`src/farmbench/catalog/equipment.ts:22-24`), and `equipment.json` has a `forage_cutter` with mow/rake and a baler with bale capability (`:400`, `:626-648`). The activation gate at `src/farmbench/tools/registry-work-order-activation.ts:522-533` builds `fleetCaps` from **all** catalog machines, so activation passes with the generic starting tractor.

## What is broken or missing now (current source)

- **F2 (Low):** the starting fleet owns none of those forage machines (`src/farmbench/catalog/data/equipment.json#starting_fleet:881-942`); the gate checks catalog-wide capability and only enforces a capable *bound* machine for `spray`/`harvest` (`:539-560`). An agent can mow, rake and bale with a combine or plain utility tractor. Not a blocker, but the equipment catalog/capability contract is cosmetic for forage.
- **S8 (Medium) — no forecast gate in cutting.** `manage_forage schedule` (`src/farmbench/tools/registry-work-order-forage.ts:43-67`) performs no forecast/trafficability check; weather is read only after the cut decision at `src/farmbench/engine/forage.ts:223-227`. `advanceCuring` adds `+9` moisture and `-6` quality per rainy day (`:276-286`); on seed 1 an early day-1 cut accumulated 5 rain hits and never reached the 18% target moisture (stage 4).
- **S7 (Medium) — cut does not consume a real stand.** Cutting a bare field is allowed (`src/farmbench/engine/forage.ts#standCanBeCut:61-65`) and the cut clears `forageKgHa` without using it in bale tonnage.

## Exact fixes

- Restrict the capability gate to owned/serviceable fleet for forage ops: in `src/farmbench/tools/registry-work-order-activation.ts:522-533`, build `fleetCaps` from `state.machinery.machines` joined to the catalog, or add `forage_cutter` + baler to `starting_fleet` in `src/farmbench/catalog/data/equipment.json:881` so the agent actually owns the capability it uses (F2).
- Add a forecast-based mow gate/advice in `manage_forage schedule` using `forecastWeather` (`src/farmbench/engine/weather.ts#forecastWeather`): refuse or warn when rain probability is high across the next 3 days, and surface a `cutWindow` in `manage_forage status` (S8).

## Citations

- `lat.md/crops.md#Forage enterprise` → `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries`, `src/farmbench/engine/forage.ts#beginForageCut`, `#applyForageWorkOrderCompletion`
- `lat.md/scheduler.md#Work orders`, `#Scheduling loop` → `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion:1172`, `src/farmbench/engine/crop-operations.ts:910-913`
- `lat.md/weather.md#Forecasts` → `src/farmbench/engine/weather.ts#forecastWeather`, `src/farmbench/engine/forage.ts:223-227`
