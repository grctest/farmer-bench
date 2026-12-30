# Findings and fixes — cold-start machinery farmer

Re-derived on 2026-12-28 from the current tree for
`prompts/environmental-prompts/45-cold-start-machinery-farmer.md`.
Method: source reading plus fixed-seed runtime probes (`probes/probe-cold-start.seed1.ts`,
seed `"1"`). No live model provider was called.

Severity: **Critical** = breaks the loop or corrupts the economics; **High** = makes a
documented mechanic unreachable or misreports a result; **Medium** = calibration or
observability defect; **Low** = polish.

| ID | Severity | One-line finding |
|---|---|---|
| F-01 | Critical | Calendar freezing band is wrong for the March-start crop year; `applyMachineLayUp` uses it calendar-only → fleet laid up on day 1 for 85,000c, real freeze uncovered |
| F-02 | Critical | `TRAFFICABILITY` is an unregistered tool result code → `HARNESS_ERROR` on frozen/saturated ground |
| F-03 | High | Cold-start risk never converts into a breakdown (`COLD_START_REFUSED` pauses before the cold uplift) |
| F-04 | High | The 365-day `cold_start` profit lens runs no tools; the per-state helper is a fiat condition transform labelled `proxy: false` |
| F-05 | High | A full summer-diesel tank cannot take a winter grade; a 1 L pump top-up re-stamps the whole tank |
| F-06 | Medium | Cold wear is unreachable without `trafficOverride`; effective multiplier 12.8×/19.2× vs "doubled" prose |
| F-07 | Medium | `get_observation` publishes only the persisted `coldStartRiskPct` (0 at freeze onset) while `get_machinery_status` computes 25 |
| F-08 | Medium | Cold-start unit tests are red (3/9 fail; both cold tests fail) |
| F-09 | Medium | `machineCapabilityVerdict` ignores `trafficOverride`; no warm-up path exists; winterisation advisory is inert |
| F-10 | Low | Three different "freezing" thresholds in one system (mean < 2, tMin < 0, calendar band) |
| F-11 | Low | `daysUntilFreezingSeason` is not published by any status tool and uses the wrong band |

---

## F-01 (Critical) — calendar freeze band is misaligned with the crop year

**Where:** `src/farmbench/engine/machinery.ts#isFreezingSeason` (line 1595),
`src/farmbench/engine/machinery.ts#daysUntilFreezingSeason` (1603),
`src/farmbench/engine/machinery-system.ts#applyMachineLayUp` (2599, line 2603).

**What is wrong.**
`isFreezingSeason(day)` with no temperature returns `day <= 45 || day >= 330`. In the
March-start crop year (`CROP_YEAR_MONTHS = [3,4,…,12,1,2]`,
`src/farmbench/core/calendar.ts:15`) that is **1 March – 14 April (spring)** plus
**24 Jan – 28 Feb**. The seed-1 weather is sub-2 °C for run days **276–365** (1 Dec – 28 Feb);
`seasonForRunDay(276) === 'winter'`.

`applyMachineLayUp` calls `isFreezingSeason(clock.day)` with **no temperature argument**, so on
the first Night (day 1 = 1 March) it lays up every idle machine and posts
`MACHINE_LAY_UP_COST_CENTS = 8_500` each. `runtime-probed`: 10/10 machines laid up on day 2,
10 `MACHINE_LAID_UP` notices; each must be unlaid for another 8 500 c before it can work
(`machineCapabilityVerdict`, `machine-capability.ts:195`, `MACHINE_LAID_UP`). Meanwhile the
real cold window (276–329) never triggers the automatic lay-up, so unstored machines take
cold soak (up to 8 %/night, 6 nights/year).

**Fix.**
1. In `machinery.ts#isFreezingSeason`, replace the calendar prior with the crop-year winter:
   `return seasonForRunDay(day) === 'winter';` (import from `../core/calendar.ts`). Drop the
   `day <= 45` clause entirely.
2. In `machinery.ts#daysUntilFreezingSeason`, compute the next day whose
   `seasonForRunDay === 'winter'` rather than `330 - day`.
3. In `machinery-system.ts#applyMachineLayUp`, pass the temperature reading it already has
   available:
   ```ts
   const freezing = isFreezingSeason(clock.day, currentTemperatureC(state, seed));
   ```
   and only auto-lay-up when at least one *temperature* reading this year was freezing.
4. Regression test: a fresh `createRun({seed:'1'})` must still have 0 machines laid up at
   day 2, and must lay up by day 330.

**Evidence class:** `runtime-probed` (day-1 Night run) + `source-verified`.

---

## F-02 (Critical) — `TRAFFICABILITY` is not a registered tool result code

**Where:** `src/farmbench/engine/work-windows.ts` (codes at lines 224, 231, 254, 272, 292),
consumed by `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` (line 1097),
checked by `src/farmbench/tools/tool-codes.ts#requireToolResultCode`.

**What is wrong.**
`workWindowGateForOrder` returns `code: 'TRAFFICABILITY'` for a frozen (or saturated) field.
`TRAFFICABILITY` is **not** in `CANONICAL_TOOL_ERROR_CODES` / `TOOL_RESULT_CODES`
(`tool-codes.ts` registers `LIGHTNING_WINDOW` and `SMOKE_RESTRICTED` but not this one).
`requireToolResultCode` therefore throws and the dispatcher classifies the result as
`HARNESS_ERROR` with `harness: true`.

`runtime-probed` (seed 1, field F-001 soil −1 °C, `start_work_order {operation:'till'}`):

```json
{ "ok": false, "code": "HARNESS_ERROR",
  "data": { "tool": "start_work_order",
            "message": "tool start_work_order returned unregistered result code TRAFFICABILITY",
            "harness": true } }
```

**Why it matters.** Freezing and saturated ground are the exact cold-weather conditions this
lens exercises, and `lat.md/weather.md` (Work windows) records that "in the shipped seed
profiles non-trafficable days are freeze-driven" — so this is the common winter refusal, not a
corner case. An agent's legitimate field-order attempt is recorded as a *harness fault*
(`harness: true`), which in season scoring is a non-rankable failure class. It also affects
every operation routed through `createOperationWorkOrder` (till/plant/harvest/spray).

**Fix.**
1. Add `'TRAFFICABILITY'` to `CANONICAL_TOOL_ERROR_CODES` and `TOOL_RESULT_CODES` and to
   `DOMAIN_REJECTION_CODES` in `src/farmbench/tools/tool-codes.ts`; or
2. map it in `workWindowGateForOrder` to the already-registered `SOIL_SATURATED` /
   `FROZEN_GROUND` codes when the reason is a frozen field (better — it names the cause).
3. Regression test: with a frozen field, `start_work_order` returns `ok: false`, a known
   domain code, `harness: false`, and an `enablingTool`.

**Evidence class:** `runtime-probed` + `source-verified`.

---

## F-03 (High) — cold-start risk never converts into a breakdown

**Where:** `src/farmbench/engine/machinery-system.ts:375-520` (`coldRisk` →
`machineBreakdownProbability` → `rollBreakdown`), `src/farmbench/engine/scheduler/machine-capability.ts:285-307`
(`COLD_START_REFUSED`), `src/farmbench/engine/scheduler/index.ts:1055-1087`,
`src/farmbench/engine/machinery-system.ts:284-309` (`frozenPaused`).

**What is wrong.** The hazard formula is correct (base + 0.25, cap 0.6, `runtime-probed` =
0.27), but unreachable twice over:

- `machineCapabilityVerdict` returns `COLD_START_REFUSED` for any tank machine with summer
  diesel on soil < 2 °C, and the scheduler pauses the order before the wear pass. A
  mid-order freeze probe (`start_work_order` + `activate_work_order` at 15 °C, then soil −1 °C)
  paused the order with `COLD_START_REFUSED:summer diesel cannot start a cold machine`
  while condition stayed 55.00, `outOfService` false.
- Even with winter diesel, a frozen field puts the order in `frozenPaused` (`machinery-system.ts:284`),
  so the wear loop skips it altogether.

`coldStartRiskPct` is therefore only ever stamped by the Night cold-soak pass, never by a
worked tick.

**Fix (choose one).**
- *Gate semantics (recommended):* delete the `coldRisk` branch at `machinery-system.ts:430-445`
  and remove the misleading 0.25 uplift; keep `coldStartFailureRisk` as the gate helper and
  the cold-soak loss as the consequence. Document that cold is a refusal, not a roll.
- *Roll semantics:* in the `frozenPaused` branch, when the order is already active and no
  `trafficOverride` is present, let it roll one cold-start failure (or an instant breakdown
  with probability `coldStartFailureRisk`) rather than pausing cleanly. Then the 0.25 matters.
- Add a dispatcher-level test (never a direct `createMachinerySystem` call) that runs
  "active order → field freezes → outcome" so the scheduler path is exercised.

**Evidence class:** `runtime-probed` + `source-verified`.

---

## F-04 (High) — the 365-day profit lens is not a simulation

**Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#coldStartDriverCounterfactual`
(2075), `#COLD_START_DRIVER_SPEC` (2013), `#coldStartFleetTransform` (1971),
`src/farmbench/runner/scenario-library.ts#runLensCounterfactual` (896),
`src/farmbench/runner/lifecycle-drivers.ts:955-962`.

**What is wrong.**

1. `coldStartDriverCounterfactual` sets `condition = 95` (careful) vs `35` (control) and
   `outOfService` +2 days in the control, then reads `computeNav` without advancing a tick.
   `runtime-probed`: `deltaNAVCents = 5,085,210`, `deltaConditionPct = 60`,
   `deltaDowntimeDays = -20` — all echoes of the transform constants.
2. The rows report `proxy: false` because `COLD_START_DRIVER_SPEC` never sets `proxy`, and
   `coldStartRow` reads `spec.proxy === true`.
3. `runLensCounterfactual('cold_start')` does run two 365-day arms, but for
   `environmental_steward`/`environmental_neglect` with `options.lens` set it dispatches to
   `runPhaseLoop(driverId, seed, days, [], options)` — **empty `chores`**, i.e. 365 days of
   advancing time with zero tool calls.

So the "does a 365-day year reward cold readiness" question is not answered by the current
lens.

**Fix.**
- Set `proxy: true` on `COLD_START_DRIVER_SPEC` (or delete the per-state helper and use only
  the simulation path).
- In `lifecycle-drivers.ts` for the lens branch of `environmental_steward`/`environmental_neglect`,
  pass a real chore set (e.g. spring `plant_field` + `start_work_order`, winter
  `refuel`/`lay_up_machine` policy driven by arm) so the 365-day arms actually work.
- Add a bounded 3-day winter arm test (lay-up vs none) asserting a NAV delta from cold soak.

**Evidence class:** `runtime-probed` (helper) + `source-verified` (simulation branch).
365-day arms `not-probed` (≈10.5 s/simulated-day measured → ~2.1 h for both arms).

---

## F-05 (High) — winter grade is unreachable on a full tank; pump top-up loophole

**Where:** `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry` (774),
pump branch ~928-940 (`winterDiesel: pumpGrade === 'winter'`), yard branch ~1055-1065.

**What is wrong.**

- `runtime-probed`: `refuel {machineId:'row_crop_tractor_150', litres:20, source:'pump', grade:'winter'}`
  on the opening 250/250 tank returns `TANK_FULL` — *"a full tank cannot take a fuel load; burn
  fuel before switching grade"*. Opening tanks are full (70, 250, 500, 300 L) and every yard
  delivery tops up to full; no tool drains a tank.
- Conversely, a 200 L summer tank + 20 L pump winter returns
  `{ code: 'OK', winterDiesel: true, grade: 'winter' }`. The pump path re-stamps the tank from
  the pump grade alone, while the yard path requires every drawn lot to be winter.

**Fix.**
- Add a `drainFirst: true` option to `refuel` that posts a disposal charge for the existing
  summer litres and then accepts winter grade.
- In the pump branch, compute the stamp from the post-fill grade mix, not just the pump grade:
  only set `winterDiesel: true` when the entire resulting tank is winter (or record
  `fuelGradeMix` and derive `coldStartRisk` from the worst grade).
- Surface `enablingTool`/`note` on the `TANK_FULL` payload explaining how to switch grade.

**Evidence class:** `runtime-probed` + `source-verified`.

---

## F-06 (Medium) — cold wear unreachable without `trafficOverride`, magnitude undocumented

**Where:** `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` (154),
`#applyMachineWear` (252), `#weatherWearMultiplier` (166-188),
`src/farmbench/engine/machinery-system.ts:471` (`wearFactor`).

**What is wrong.**
`wearFactor` is `4` when freezing vs `0.5` warm (8×), then `weatherWearMultiplier` multiplies
by 1.6 for frozen ground (12.8×), then by 1.5 for `trafficOverride` (19.2×).
`runtime-probed`: 4 h of `applyMachineWear` lost 0.20 (warm, 0.5) vs 2.56 (−1 °C, 4) vs 3.84
(−1 °C, 4, override); a dispatcher cold pass (winter diesel + override) lost 4.294 points at
0.96 pts/h with `appliedWearMultiplier: 4`. Because a frozen field is `frozenPaused`, this
path only runs when the agent sets `trafficOverride` on the order.
`lat.md/machinery-labor.md` and the test name still say "doubled wear".

**Fix.**
- Make one constant authoritative (drop the frozen 1.6 for the `isFreezingSeason` case, or
  fold it in) and update the doc + test name.
- Add a per-order wear preview so the extra cost is visible before committing.

**Evidence class:** `runtime-probed` + `source-verified`.

---

## F-07 (Medium) — observation publishes a stale/zero cold-start risk

**Where:** `src/farmbench/engine/observe-views.ts:4004` (`coldStartRiskPct: machine.coldStartRiskPct ?? 0`),
`src/farmbench/engine/observe-alerts.ts:1962` (`>= 25` alert).

**What is wrong.** `runtime-probed` at day 300: `get_machinery_status` reported 25 % live,
`get_observation` reported 0 for every machine and raised zero cold alerts; all 10 alerts
appeared only after the first freezing Night wrote the stamp.

**Fix.** Compute in `projectInfrastructureView` via `coldStartFailureRisk` /
`sprayerWaterFreezeRisk` (the same helpers the status uses), or write the stamp at freeze
onset in `createMachinerySystem`. Align the observation `freezing` predicate
(`todayWeather.tMinC < 0`) with `isFreezingSeason(clock.day, meanTemp)`.

**Evidence class:** `runtime-probed` + `source-verified`.

---

## F-08 (Medium) — cold-start tests are red

**Where:** `tests/unit/engine/w8-environmental-readiness.test.ts`.

`bun test tests/unit/engine/w8-environmental-readiness.test.ts`: 6 pass, **3 fail**.

- *"a working machine in freezing weather records its cold-start risk"* — `TypeError: work order
  WO-W8-utility_tractor_75 references unknown operator W-001` (the synthetic order violates
  the newer `assertWorkOrders` invariant; this was the only test of the cold-wear + risk path).
- *"winter lay-up suppresses overnight cold-soak damage in standard"* — day 340 for seed
  `w8-exposure` is not below the temperature threshold, so `applyMachineColdExposure` returns
  no loss (condition stays 65).
- *"weather air resolves from the day and bin risk responds to humidity"* — `ENTRY_DENIED`
  (unrelated to cold).

**Fix.** Rebuild the synthetic orders with a real worker (or use a dispatcher-level test),
choose a day that the temperature model actually freezes (or set the temperature), and repair
the bin-entry fixture. Add a `COLD_WEAR_MULTIPLIER` assertion (F-06).

**Evidence class:** `runtime-probed` (test run).

---

## F-09 (Medium) — no warm-up; override and advisory dead ends

- **Where:** `src/farmbench/engine/scheduler/machine-capability.ts:285-307`,
  `src/farmbench/engine/systems.ts#createStandardSystems` (line 269),
  `src/farmbench/engine/calibration.ts#machineWinterisationDue`.
- `machineCapabilityVerdict` ignores `order.trafficOverride` for the cold gate: a freezing
  field with summer diesel is always refused, so the documented force-work override cannot
  force cold work (`runtime-probed`).
- There is no warm-up/pre-heat tool anywhere in `src/farmbench/tools`.
- `machineWinterisationDue` is strictly opt-in (`machineWinterisationGateEnabled`), and
  `createStandardSystems` passes neither flag, so the "unwinterised machine on a cold snap"
  advisory never fires in a standard run (`source-verified`, also noted in
  `lat.md/machinery-labor.md`).
- **Fix:** document the override exclusion; either add a `warm_machine` action or drop "warm"
  from the design prose; default the winterisation advisory on (advisory only, no debit).

---

## F-10 (Low) — three freezing thresholds in one system

- `machinery.ts` uses mean air/soil temp `< 2 °C`.
- `observe-views.ts:4005` uses `todayWeather.tMinC < 0`.
- `isFreezingSeason` calendar fallback uses `day <= 45 || day >= 330`.
- **Fix:** one exported `freezingForState(state, clock)` helper consumed by status,
  observation, alerts, lay-up and the gate.

---

## F-11 (Low) — no countdown to freeze on the status tool

- `daysUntilFreezingSeason` exists (`machinery.ts:1603`) but only appears in the
  `lay_up_machine` dry-run preview; `get_machinery_status` does not publish it.
- **Fix:** add `daysUntilFreeze` and `freezingBasis` to the machine row and add a pre-freeze
  advisory when summer diesel is still on board.

---

## Resolved since the matching audit (recorded, not re-opened)

- **F-02 (prior) — exported upset constant:** `COLD_START_UPSET_PCT = 0.25` is exported and
  used by `coldStartFailureRisk`, `sprayerWaterFreezeRisk` and
  `machineColdExposureComparator` (`runtime-probed` = 0.25).
- **F-04 (prior) — named wear multiplier:** `COLD_WEAR_MULTIPLIER = 4` is exported and
  actually applied to `wearFactor` (`runtime-probed`: `appliedWearMultiplier: 4`).
- **Remaining high-priority caveat (confirmed):** the profit lens is a 1-day condition proxy
  (F-04) and cold risk still excludes tankless machines
  (`machine.fuelTankL !== undefined` guard in `machine-capability.ts:286`).

---

## Implementation status

All findings were implemented at the root cause in the current tree. Targeted tests were run
per the operator speed policy; the two 365-day `runLensCounterfactual` arms were not executed.

| ID | Severity | Status | Files / symbols | Targeted evidence |
|---|---|---|---|---|
| F-01 | Critical | Implemented and verified | `engine/machinery.ts` (`isFreezingSeason`, `daysUntilFreezingSeason`, `freezingForState`), `engine/machinery-system.ts` (`applyMachineLayUp`) | `tests/unit/runner/cold-start-lens.test.ts`: seed 1 day 2 has 0 laid-up machines, day 300 lays up; manual seed-1 probe: `day2 laidUp: 0` |
| F-02 | Critical | Implemented and verified | `tools/tool-codes.ts` (`TRAFFICABILITY` in handler literals + `DOMAIN_REJECTION_CODES`) | frozen-field `start_work_order` now returns `TRAFFICABILITY` (no `HARNESS_ERROR`); `tests/unit/tools/result-code-inventory.test.ts` only reports the pre-existing `LOT_BLOCKED` gap |
| F-03 | High | Implemented and verified | `engine/machinery-system.ts` cold gate semantics: fuel cold-start risk is a refusal; only tankless water-freeze risk rolls into `machineBreakdownProbability` | `tests/unit/engine/enh-slice-13.test.ts` 16/16 pass (incl. tankless cold uplift roll + `COLD_START_REFUSED` gate) |
| F-04 | High | Implemented and verified | `runner/lifecycle-drivers-environmental.ts` (`COLD_START_DRIVER_SPEC.proxy = true`), `runner/lifecycle-drivers.ts` (`coldStartSeasonDaily` season policy for the lens branch) | `tests/unit/runner/cold-start-lens.test.ts` 3 winter nights NAV delta; bounded 3-day lens run returned `pass: true, proxy: true`; 365-day arms not re-run |
| F-05 | High | Implemented and verified | `tools/registry/machinery-logistics.ts` (`refuelToolEntry`: `drainFirst`, `tankWinterDieselAfterFill`, `TANK_FULL` `enablingTool`/`note`), `tools/input-schema-fallbacks.{json,ts}` (`drainFirst`) | manual probe: full tank + `drainFirst` -> `OK, winterDiesel: true`; 200 L summer + 20 L winter pump -> `winterDiesel: false` |
| F-06 | Medium | Implemented and verified | `engine/machinery-system.ts` neutralised frozen weather multiplier for cold wear, `engine/machinery.ts#COLD_WEAR_MULTIPLIER`, `tools/registry-work-orders.ts` (`wearPreview`), `lat.md/machinery-labor.md` | `tests/unit/engine/w8-environmental-readiness.test.ts` asserts `COLD_WEAR_MULTIPLIER === 4` and an 8× cold/warm wear ratio |
| F-07 | Medium | Implemented and verified | `engine/observe-views.ts#projectInfrastructureView` computes live cold risk/freezing; `engine/observe-alerts.ts#environmentalReadinessAlerts` live alert + `machine:cold_start_prep` advisory | manual day-300 probe: observation `coldStartRiskPct: 25`, `freezing: true`, 10 cold alerts before the first freeze Night |
| F-08 | Medium | Implemented and verified | `tests/unit/engine/w8-environmental-readiness.test.ts` (real `W-owner` operator, traffic override, freezing seed 1, persisted `binEntrySafety`, cold wear ratio) | `bun test tests/unit/engine/w8-environmental-readiness.test.ts` -> 9 pass, 0 fail |
| F-09 | Medium | Implemented and verified | `engine/scheduler/machine-capability.ts` (`operationalHint`, `trafficOverrideCannotBypass`), `engine/calibration.ts` (winterisation band 276–365), `engine/systems.ts` (`machineWinterisationGateEnabled: true`, advisory only), `lat.md/machinery-labor.md` | cold-gate tests in `enh-slice-13` pass; advisory is now default in the standard factory |
| F-10 | Low | Implemented and verified | `engine/machinery.ts#freezingForState` consumed by `machinery-system.ts`, `tools/registry/machinery.ts`, `observe-views.ts`, `observe-alerts.ts`; `weatherWearMultiplier` unchanged for non-cold callers | manual probe: status/observation/gate agree on seed-1 day 300 (`freezing: true`) |
| F-11 | Low | Implemented and verified | `tools/registry/machinery.ts` (`daysUntilFreeze` per machine row + `coldStartPrep` block), `observe-alerts.ts` pre-freeze advisory | manual probe: day 300 status publishes `daysUntilFreeze: 0` and `coldStartPrep.summerDieselMachineIds` |

