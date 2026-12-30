# Stage 3 — Cutting and curing

Audit run header: seed=1 (`--seed 1`) | ruleset=realism_v1 (standard) |
opening=standard `buildStartingState` (F-001, 40 ac, $100,000 cash) |
horizon=365 days (Y0 D1..D365) | runtime=not re-probed.

## Scope

`manage_forage action=schedule operation=mow_forage`, then `rake_forage`;
verify work-order effects, seeded weather, `advanceForageNight`, rain/moisture/
quality changes and actionable blocked/recovery notices.

## Trace

| Gate | Finding | Evidence class |
|---|---|---|
| Exposed | The single `manage_forage` entry accepts `action=schedule`, `operation ∈ {mow_forage, rake_forage, bale_forage}` (`FORAGE_OPERATIONS`), with `fieldId/field_id`, `cropId/crop_id/forage`, `acres`, `storageId/storage_id`. | source-verified |
| Reachable | `mow_forage` precondition check `forageCutBlockReason` refuses `UNKNOWN_FIELD`, `UNKNOWN_PRODUCT`, `VALIDATION_ERROR`, `NO_FORAGE_STAND`, `CAPACITY_EXCEEDED`, `ALREADY_CONTAINED`, `RECORD_CAP_EXCEEDED`; an existing non-terminal harvest/mow on the field returns `PRECONDITION_FAILED` naming the workOrderId and reason. `rake_forage` requires a non-baled windrow (`PREREQUISITE`), refuses zone arguments and requires the requested `acres` to equal the recorded `cutAcres`. | source-verified |
| Executed | The handler calls `createOperationWorkOrder(state, operation, orderInput, {kind:'forage_field', operation, cropId, storageId})` from `registry-work-orders.ts`, creating a `proposed` work order. The agent activates it (`activate_work_order`) with a mower whose `crop_scope` covers the crop (`forage_cutter` covers `alfalfa`, `cover_mix`) and a free operator; work-window class is `outdoor` (trafficability/smoke/lightning via `workWindowGateForOrder`). `runScheduler` advances and on completion `applyFieldOperationCompletion` → `applyForageWorkOrderCompletion`. | source-verified |
| Effective | `beginForageCut` computes initial cut moisture from seeded weather (`dailyWeather(seed, clock.day)`: 68 + (RH−70)×0.25, clamped 55–88), `cutYieldKgHa = profile.yieldKgHa × min(1, gddAccrued/gddTarget) × plantingFitness` (stand) or `min(profile.yieldKgHa, field.forageKgHa)` (pasture), and `qualityPct = baseQuality × stand.cumulativeQuality`. It stamps `lastForageCutYearIndex/Day` and reduces pasture `forageKgHa` by the cut share. `rake_forage` completion adds +2 quality (cap 100) on the live windrow. | source-verified |
| Night caller | `advanceForageNight` is invoked once per Night from `src/farmbench/engine/labor-system.ts#createLaborSystem` → `runNightDomainPasses` (single call site; no double advance). It skips advancement on the cut day (ordinal equality) and otherwise runs `advanceCuring` → `cureWindrowDay` against `dailyWeather(seed, clock.day)`: `drying = max(0, (tMax+tMin)/2 − 8)×0.45 + (100−RH)×0.12`; `rained = precipMm > 1` adds +9 moisture and a rain hit; quality −6 on rain and −1 whenever moisture > 30 (floor 35); status becomes `ready` when moisture ≤ safe band max (18 %). | source-verified |
| Observable | `forageAlerts` publishes `forage:ready:<fieldId>` (medium, enable `manage_forage`) and `forage:rain:<fieldId>` (low). `manage_forage status` and the observation `forage` block publish `moisturePct`, `qualityPct`, `rainHits`, `cureAdvice`, `daysToBaleWindow`, `rainRiskDays`, `safeMoistureBandPct`, `cutMoistureBandPct`. | source-verified |
| Settled/durable | Work order fuel/wear posts through the scheduler; the windrow persists in `extendedSystems.forage.fields` under `assertForageState` bounds (moisture 0–100, quality 0–100, cutAcres ≤ field.acres). A forage cut refuses a normal `harvest_field` for the same crop-year (both in `createOperationWorkOrder` and `createHarvestWorkOrder`). | source-verified |

### Failure/rollback behaviour

- A failed `mow_forage` completion (e.g. the stand no longer yields) returns the
  state unchanged inside `applyForageWorkOrderCompletion`; no notice is emitted
  and the work order is still marked complete.
- Rain and drying are deterministic from the run seed and day; the status
  forecast uses the same `cureWindrowDay` as the Night pass, so projected
  `daysToBaleWindow` matches a future Night's curing step for the same seed
  (weather day indexing aside).

## Defects found in this stage

- **F-02 (Medium)** — when `mow_forage` is scheduled without an explicit
  `acres` on a pasture-only field whose `pastureAcres < field.acres`, the
  handler's default (`pastureAcres`) is used only for the precondition check
  and is **not** put into `orderInput`. `createOperationWorkOrder` →
  `acresForZoneCreate` then defaults the order to `field.acres`. At completion
  `beginForageCut` returns `CAPACITY_EXCEEDED`, `applyForageWorkOrderCompletion`
  returns state unchanged, the windrow is never created and the order still
  completes (fuel/wear posted). Planted stands use `field.acres` so they are
  unaffected.
- **F-08 (Low)** — `forageCutBlockReason` never checks the catalog harvest
  window (alfalfa months 5,6,8,9) or stand stage (`mature`); any positive GDD
  fraction can be cut, including a seedling or dormant stand. The docs also
  say the combustion draw applies "above the catalog severe-moisture gate",
  while the source sets `combustionRiskPct` above the *safe band* (18 %) and
  refuses baling at/above the severe gate (22 %).

## Stage verdict

**Partially functional (source-verified).** The cut → cure → rake state machine,
seeded weather, Night advancement and alerts are all present with a live
caller, but the default mow acreage can silently complete without a windrow,
and the crop calendar/stage gate is absent. Runtime not re-probed.
