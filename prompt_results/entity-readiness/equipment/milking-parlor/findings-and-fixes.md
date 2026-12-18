# Findings and fixes — the milking parlor (`milking_parlor`)

Ranked Critical / High / Medium / Low. Every finding is source-derived (current `src/`); no runtime probe was performed. Each has an exact file/symbol fix and a paired positive/negative regression scenario.

| ID | Severity | Status | Title |
|---|---|---|---|
| MP-USED-NAV | Medium | Open | Used parlor mints NAV ≈56% below its 4,500,000¢ price (condition/hours/age discounted twice) |
| MP-WINTER-MILK | Medium | Open | No frozen-water-line / icy-approach gate before a winter milking |
| MP-MUD-WEAR | Medium | Open | Mud ×2.5 branch of `weatherWearMultiplier` unreachable from parlor collect |
| MP-MILK-WO | Medium | Open | Milking is a synchronous collect, not a bound work order; `milkingQueued` has no activation path |
| MP-BUSY-DEAD | Low | Open | `PARLOR_BUSY` guard unreachable; `parlorSessionCows` always reset to 0 |
| MP-BOOTSTRAP-TOOL | Low | Open | `dairyBootstrapPath` advertises non-existent tool `collect_products` |
| MP-OBS-SCHEMA | Low | Open | `Observation.parlourCrew` interface omits `mastitisCases` emitted by its view |

No Critical or High findings: the core milking loop, settlement and recovery paths have live callers and non-destructive refusals.

---

## MP-USED-NAV — Medium — Open

**Claim (source-verified arithmetic).** Buying the used parlor for 4,500,000¢ stamps `fullConditionValueCents = equipment.purchase_price_cents = 9,000,000`, `condition = 58`, `engineHours = 2000`. `realisticResaleValueCents` → `appraisalResaleCents` then applies condition 0.58, hours wear 0.40, age 0.10 and the retained 0.25 haircut: `9,000,000 × 0.58 × 0.50 × 0.75 = 1,957,500¢`. Because NAV sums `resaleValueCents` (`engine/scoring.ts:780`), the purchase immediately destroys ≈2,542,500¢ of NAV relative to cash paid. The 4,500,000¢ used price already encodes condition/hours/age, so the appraisal discounts them a second time.

**Evidence.** `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` lines 1162–1196; `src/farmbench/engine/machinery.ts#realisticResaleValueCents`, `#resaleValueAtCondition`, `#USED_MACHINE_CONDITION`, `#USED_MACHINE_SALE_HAIRCUT_PCT`; `src/farmbench/engine/transaction-friction.ts#appraisalResaleCents` lines 122–137; `src/farmbench/engine/scoring.ts:780`.

**Exact fix.** `src/farmbench/engine/machinery.ts#realisticResaleValueCents`: add an optional `acquisitionCostCents` input and, when present, apply the appraisal factors relative to that paid basis instead of the new-unit `fullConditionValueCents` (i.e. do not re-apply condition/hours/age/haircut to a price that already includes them). In `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` (buy handler, lines 1178–1196) pass `acquisitionCostCents: costCents` for used units and set the initial `resaleValueCents = costCents`. Keep `withRecomputedResale` and `machineSaleQuoteCents` reading the same helper so NAV, sale quote and repairs stay on one authority.

**Regression scenarios.**
- Positive: buy used at 4,500,000¢ → opening NAV delta equals −4,500,000¢ cash +4,500,000¢ equipment (no unexplained drop); immediate `sell_machine` realizes the published condition/hours basis once and reconciles the equipment ledger exactly.
- Negative: a used purchase followed by one wear recompute must not fall below the condition-only basis for 58 condition / 2,000 h; a new purchase must keep its 9,000,000¢ basis until wear, with no haircut applied at acquisition.

---

## MP-WINTER-MILK — Medium — Open

**Claim (source-verified).** `collectLivestock` has no refusal for frozen water lines or icy approaches. In freezing weather the collect proceeds and only charges `wearFactor = COLD_WEAR_MULTIPLIER (4)` plus an optional `force` ×1.5 wear uplift. `coldStartFailureRisk` is published in status and used in the Night wear/breakdown pass for tanked field kit, but never gates a milking; the parlor has no fuel tank (`fuel_capacity_l: null`), so it uses `sprayerWaterFreezeRisk` for cold exposure only. A "forced" winter milking is therefore a wear consequence, not an enforced approach/water-line precondition.

**Evidence.** `src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock` lines 1452–1480, 1835–1842; `src/farmbench/engine/machinery.ts#coldStartFailureRisk`, `#sprayerWaterFreezeRisk`, `#COLD_START_UPSET_PCT`; `equipment.json` `milking_parlor` row.

**Exact fix.** In `src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock`, after resolving `parlor` and `tMinC`, add a `MILKING_FROZEN_APPROACH` refusal keyed to persisted seams (`herd.waterSystem` thaw stamp / yard approach state; `state.livestock` water outage), returned with `enablingTool: 'manage_livestock action:water'` or `waterAction:'thaw'`. Allow `input.force === true` only as an explicit documented override that stamps `forcedWinterMilking: true` on the herd and raises a notice; make the override visible in the collect response.

**Regression scenarios.**
- Positive: on a freezing day with unthawed lines, collect returns `MILKING_FROZEN_APPROACH` with the enabling tool and posts no milk, wear or cash; after `manage_livestock action:water waterAction:'thaw'`, collect succeeds.
- Negative: `force: true` on the same state neither silently succeeds nor mints saleable milk — it stamps the override and the notice, and applies only the already-published cold wear.

---

## MP-MUD-WEAR — Medium — Open

**Claim (source-verified).** `engine/machinery.ts#weatherWearMultiplier` implements mud ×2.5 (`MUD_WEAR_WATER_FRACTION = 0.85`), frozen ×1.6 and forced ×1.5. The parlor collect builds `MachineWeatherContext` with only `temperatureC`, `freezing` and `trafficOverride`; it never supplies `waterFraction`, and there is no persisted parlour-floor water/hygiene seam anywhere in `src/farmbench`. Consequently the mud ×2.5 branch is unreachable for milking: a muddy parlour floor/entrance has no effect on condition, NAV or yield, and the advertised "best clean dry level floor / worst mud at the entrance" conditions are only partly simulated.

**Evidence.** `src/farmbench/engine/machinery.ts#weatherWearMultiplier` lines 179–202; `src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock` lines 1466–1470, 1835–1842; absence of any `parlorFloor*`/`waterFraction` consumer in the dairy path (grep confirmed only field-work `workWeatherContext` supplies `waterFraction`).

**Exact fix.** Add `parlorFloorWaterFraction?: number` (or a `parlorHygienePct` seam with a documented conversion) to `MachineState` in `src/farmbench/engine/state/land-state.ts`; expose a paid `manage_dairy action:clean_parlor` tool beside `clean_spill` that stamps it clean; in `src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock` pass `weather: { ...milkingWeather, waterFraction: parlor.floorWaterFraction }`; publish the floor state and cleanliness alert in `get_machinery_status` and `get_dairy_status`.

**Regression scenarios.**
- Positive: a floor above 0.85 water with `force: true` yields `min(5, hours × 0.5 × 0.1 × 2.5 × 1.5)` wear and a notice naming `clean_parlor`.
- Negative: a clean dry floor (water 0) yields the base `0.5` wear multiplier; a caller-supplied `waterFraction` argument is echoed as ignored and cannot reduce or inflate wear.

---

## MP-MILK-WO — Medium — Open

**Claim (source-verified).** The prompt's "milk only through a real work order" is not the implemented shape. Milking is the synchronous `manage_livestock action:'collect'` handler; it charges session hours to worker/owner seams and reserves capacity in `scheduler/capacity.ts`, but creates no work order, no binder record and no activation path. `checkMachineConfigure` (named in the prompt) is a loader/implement/header gate with no parlor caller — operator skill, herd and stall binding are enforced ad hoc in `collectLivestock`. `queuedMilkingRejection` only sets `herd.milkingQueued = true`; the flag is read by `get_dairy_status` but never consumed by a scheduler that rebinds labour. There is also no `collect_products` tool (see MP-BOOTSTRAP-TOOL).

**Evidence.** `src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock`, `#queuedMilkingRejection` (lines 1181–1191); `src/farmbench/engine/machinery.ts#checkMachineConfigure`; `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`; grep of `milkingQueued` (only write, clear, and read-only status).

**Exact fix.** Either (a) register a `milk_herd` work-order variant in `src/farmbench/tools/registry-work-orders.ts` that binds `machineId`/`herd.id`/qualified `operatorId`/`animalIds`, is activated by `activate_work_order`, and whose completion calls the existing `collectLivestock` settlement once; or (b) if synchronous collect is kept canonical, remove the `milkingQueued` pseudo-queue, add a dedicated provider-visible `collect_milk` tool with an explicit inputSchema (herdId, animalIds, workerId, force) aliasing `collectLivestock`, and document that the scheduler capacity reservation is the binding gate. Add an enabling hint from `WORKER_UNAVAILABLE` to the activation/retry tool.

**Regression scenarios.**
- Positive: with a qualified worker unavailable, the rejection creates a resumable/bindable item that auto-activates (or is retried via `collect_milk`) once `hire_worker`/`rest_worker` changes readiness, and settles milk exactly once.
- Negative: activation of the same item twice cannot mint a second lot, re-post wages or double-charge parlor hours; the owner-only fallback still works.

---

## MP-BUSY-DEAD — Low — Open

**Claim (source-verified).** `collectLivestock` reads `sessionCows = sameSession ? parlor.parlorSessionCows ?? 0 : 0` and refuses when `sessionCows + requestedCows > stalls` (`PARLOR_BUSY`, lines 1340–1356). But the success path writes `parlorSessionCows: 0` unconditionally (line 1473), and no other code writes a non-zero value. The within-day guard is therefore unreachable; `parlorOperatorHoursToday` is likewise accumulated (lines 1476–1479) but never read. The per-collect `requestedCows > stalls` check still holds, so the 6-stall concurrent cap itself is not broken.

**Evidence.** `src/farmbench/tools/livestock/registry-livestock.ts` lines 1343, 1473, 1476–1479; `src/farmbench/engine/machinery.ts#MachineState.parlorSessionCows`, `#parlorOperatorHoursToday`; grep across `src/` finds no other writer.

**Exact fix.** In `src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock`, write `parlorSessionCows: sameSession ? sessionCows + requestedCows : requestedCows` (and clear it when `parlorSessionDay !== state.clock.day`) — or, if sequential instant sessions are intended to be unlimited, delete the `PARLOR_BUSY` branch and the `parlorSessionCows` seam and rely only on `PARLOR_OVER_CAPACITY`. Remove the dead `parlorOperatorHoursToday` write or consume it in `get_machinery_status`.

**Regression scenarios.**
- Positive: two collects of 4 cows each on the same day against 6 stalls return the second as `PARLOR_BUSY` (if the guard is kept), with the herd/cash/inventory unchanged.
- Negative: a collect on the next day starts a fresh session count; a retried over-capacity collect never posts a partial lot.

---

## MP-BOOTSTRAP-TOOL — Low — Open

**Claim (source-verified).** `src/farmbench/engine/dairy-operations.ts#dairyBootstrapPath` step 5 publishes `tool: 'collect_products'` for `first_milking`. No tool or alias with that name exists in `TOOL_REGISTRY` or `ENV_TOOL_NAME_ALIASES`; the canonical action is `manage_livestock action:'collect'`. The helper has no live in-tree caller, so the stale name is advisory, but it can mislead an agent that treats the bootstrap path as authoritative.

**Evidence.** `src/farmbench/engine/dairy-operations.ts` lines 112–119; `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#TOOL_NAME_ALIASES`; `src/farmbench/tools/input-schema-fallbacks.ts#ENV_TOOL_NAME_ALIASES`.

**Exact fix.** In `src/farmbench/engine/dairy-operations.ts#dairyBootstrapPath`, change step 5 `tool` to `'manage_livestock'` and add `action: 'collect'`, `product: 'milk'` to the step detail (or register `collect_products` as a real alias of `manage_livestock` in `ENV_TOOL_NAME_ALIASES` with a normalized action fallback).

**Regression scenarios.**
- Positive: resolving every `DairyBootstrapStep.tool` against `providerVisibleTools()` succeeds; the first-milking step names a callable tool and action.
- Negative: no tool-name validation test accepts a step whose tool is absent from the registry/alias table.

---

## MP-OBS-SCHEMA — Low — Open

**Claim (source-verified).** `src/farmbench/engine/observe.ts#Observation.parlourCrew` declares `herdId`, `milkingsDue`, `milkingsDone`, `milkingsMissed`, `tankTempC`, `scc`, `withdrawalTicks`, `qualifiedCrew`, `enablingTool`. `src/farmbench/engine/observe-views.ts#dairyObservationView` also emits `mastitisCases` (line 5366), which is absent from the declared wire type, so the provider-facing observation contract under-advertises a published field.

**Evidence.** `src/farmbench/engine/observe.ts` lines 2689–2700; `src/farmbench/engine/observe-views.ts` lines 5347–5379; `observe.ts:4357` publishes the slice.

**Exact fix.** Add `readonly mastitisCases: number;` to the `Observation.parlourCrew` shape in `src/farmbench/engine/observe.ts`, and add any matching field to the exported `get_observation` output schema in `src/farmbench/tools/registry/observe.ts` if that schema is hand-written.

**Regression scenarios.**
- Positive: the keys of `dairyObservationView(...).parlourCrew[0]` are a subset of the declared `Observation['parlourCrew']` keys, and the provider schema advertises `mastitisCases`.
- Negative: a dairy herd with a mastitis case publishes `mastitisCases >= 1` and the field survives `applyObservability` into `get_observation`.

Back to the [pack index](README.md).
