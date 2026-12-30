# Stage 1 — Orientation

Audit run header: seed=1 (`--seed 1`) | ruleset=realism_v1 (standard) |
opening=standard `buildStartingState` (F-001, 40 ac, $100,000 cash) |
horizon=365 days (Y0 D1..D365) | runtime=not re-probed.

## Scope

`manage_forage action=status`, `get_field_status`, `get_weather_forecast`, and
`get_profit_levers`; verify eligible crop/storage bands, current windrows/lots,
cure advice, alerts, and capacity prerequisites.

## Trace

| Gate | Finding | Evidence class |
|---|---|---|
| Exposed | `manage_forage` is registered once at order 24.85 (`field_work`, phase `M/A/E`) by `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries` and spread into `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (uniqueness enforced by `TOOL_BY_NAME`, which throws on duplicate names). It is provider-visible: no `placeholder`, no `agentSafe:false` (`isAgentAdmitted`). `TOOL_ARG_KEYS_BY_NAME` carries `action, operation, cropId, crop_id, forage, storageId, storage_id, fieldId, field_id, lotId, lot_id, targetHeadDays, note, budget`, and `schemaWithExtraArgs` adds COMMON keys (`acres`, `action`, `dry_run`, …). | source-verified |
| Reachable | `availableToolsForState` has no `prerequisite` and no `available` predicate for `manage_forage`, so it is exposed on every farm in M/A/E (no hidden-state gate). `get_field_status`, `get_weather_forecast` are `'*'`; `get_profit_levers` is `'*'`. `get_profit_levers` includes the `forage` lever (tool `manage_forage`) and `sell_forage_byproduct` (tool `sell_forage`). | source-verified |
| Executed | `dispatcher.ts#invokeToolCore` → `normalizeToolArgKeys` → `validateToolArgs` (explicit `manage_forage` schema, `additionalProperties:false`) → handler `switch(action)` on `schedule|test|budget|status`. `action=status` is a pure read (returns `state` unchanged). | source-verified |
| Effective | `status` reads persisted `extendedSystems.forage`: active windrows projected through `projectForageWindrows` (same `cureWindrowDay` the Night pass uses), lots, pending tests, `availableForageKg`, `forageCoverDays`, `forageBudgetClosure`, `forageAlerts` ids, published `FORAGE_CROPS` bands and `FORAGE_STORAGE` bands with live capacity/occupancy from `forageStorageStatus`. | source-verified |
| Observable | `buildObservation` (`src/farmbench/engine/observe.ts`) publishes a top-level `forage` block: `eligibleCrops`, `storageBands`, `activeFields`, `earlyCutPremium`, `priceFactorNow`, `rainPriceFactor`, `cutWindow` (forecast wraps at the year boundary), `windrows`, last 8 `lots`, last 8 `tests`, `budget`, `enablingTool`. `forageAlerts(state)` is merged into observation alerts in `observe-views.ts#domainObservationAlerts`. `get_field_status` exposes alfalfa stand age/`forageStage` and cover-mix `forageKgHa`/stage. | source-verified |
| Settled/durable | Read-only; no ledger or NAV change. `forage` state is optional and invariant-checked by `assertForageState` (bounded collections, unique ids, storage capacity). | source-verified |

Eligible bands are published by the tool itself (`bands`):
`FORAGE_CROPS = { alfalfa, cover_mix }` only — `alfalfa` 18 % target (safe
15–18, cut 20–30), base quality 92, 6,000 kg/ha; `cover_mix` 18 % (same band),
quality 70, 4,000 kg/ha. `FORAGE_STORAGE` = barn (0.5 %/month, 0 c/kg, 60,000
kg), field stack (4 %, 0 c/kg, 25,000 kg), wrapped bag (1.5 %, 2 c/kg, 35,000
kg), bunker (2.5 %, 1 c/kg, 80,000 kg).

Capacity prerequisites are disclosed before a bale: `status.bands.storage[]`
carries `capacityKg/occupiedKg/availableKg` from `forageStorageStatus`.

## Defects found in this stage

- **F-01 (Critical)** — `manage_forage action=status` builds its 7-day forecast
  with `dailyWeather(seed, state.clock.day + offset)` (no year wrap). On days
  360–365 (any offset pushing the day past 365) `dailyWeather` throws
  `RangeError('day must be between 1 and 365')`, the dispatcher classifies it
  as `HARNESS_ERROR` and records a harness error. `observe.ts` already wraps
  the equivalent forecast; the forage status path was missed.
- **F-05 (Low)** — `cutWindow` is only computed when `activeFields.length > 0`,
  so the dry-cut window is withheld exactly when the agent is deciding whether
  to mow a standing stand.
- **F-03 (Medium)** — the tool description says "schedule a mow/rake/bale work
  order" but never publishes the literal tokens `schedule`, `mow_forage`,
  `rake_forage`, `bale_forage`, `test`, `budget`, `status`; invalid values
  return `VALIDATION_ERROR` with only the offending value.

## Stage verdict

**Partially functional (source-verified).** Orientation reads exist and are
rich, but the status read throws a harness error in the final week of the
year, and the status `cutWindow` is conditional on the wrong state. Runtime not
re-probed.
