# Stage 4 — Settings, temperature targets and calibration

**Gate result: Partial.** `dairyTankTick` genuinely moves temperature toward the published thresholds on every tick; crossing 4 °C produces a graded dump share and reaching 9 °C zeroes held milk. Caller-supplied `tankTempC` cannot forge the outcome. There is **no live thermostat calibration seam**: `CALIBRATION_KINDS` publishes planter/sprayer/combine/tyres only, and `applyCalibrationConsequences` handles sprayer/planter/tyres, never a tank thermostat.

## Evidence matrix

| Claim | Label | Exact source symbol (file:line) | Gate |
|---|---|---|---|
| 3 °C target, 4 °C safe max, 9 °C full dump wired into tick math | source-verified | `src/farmbench/engine/dairy-operations.ts:84-98`, `:106-147`, `:248-261`, `:274-292`; caller `src/farmbench/engine/livestock-tick.ts:995-1005` | Executed, Effective |
| Crossing 4 °C affects quality/settlement via graded share | source-verified | `dairy-operations.ts:248-261`; `src/farmbench/engine/livestock-tick-helpers.ts:511-539`; `src/farmbench/tools/livestock/registry-livestock-sales.ts:764-794` | Effective |
| 9 °C actually dumps inventory at night | source-verified | `livestock-tick.ts:1153` (`productUnits: 0`); `livestock-tick-helpers.ts:511` | Effective |
| Caller `tankTempC` is reported only, not used for engine decision | source-verified | `src/farmbench/tools/livestock/registry-livestock.ts:826-844` | Effective — no caller forgery |
| `CALIBRATION_KINDS`/`INTERVAL_DAYS` contain no thermostat | source-verified | `src/farmbench/engine/calibration.ts:35-40`, `:56-63` | Exposed — **fails** |
| `applyCalibrationConsequences` covers sprayer/planter/tyres only | source-verified | `src/farmbench/engine/machinery-system.ts:620-715` | Effective — **fails** |
| `calibrate_equipment kind` rejects thermostat; kind-less call gives free +1 condition | source-verified | `src/farmbench/tools/registry/machinery-logistics.ts:44-90`, `:64-75` | Executed |
| `cool_tank` (900¢) and `service_cooler` (4,500¢) mutate persisted tank/cooler state | source-verified | `src/farmbench/tools/registry/animal-care.ts:1264-1335`; `dairy-operations.ts:195-197` | Executed, Effective |

## Full trace

**Public tool / exact schema.** `manage_dairy` actions `cool_tank`, `service_cooler`, `get_dairy_status` (`animal-care.ts:1233-1352`); provider schema keys `['action','herdId','herd_id','tankTempC']`. `calibrate_equipment` (`machinery-logistics.ts:44`) provider keys include `kind`, `machineId`/`machine_id`, `workerId`/`worker_id`. No tool action named `set_thermostat`, `calibrate_thermostat`, or `set_tank_target`.

**Registration / availability predicate.** `manage_dairy` order 94.5, domain `livestock`, phase M/A/E; `calibrate_equipment` order 69, domain `machinery`, phase M/A/E. Both registered once (`src/farmbench/tools/registry.ts:380-441`). Neither declares an `available` predicate.

**Handler.** `dairyTankTick` returns `{tankTempC, dumpShare}`; `tankDumpNotice` emits `WARM_TANK` or `COOLER_FAILURE` only at night with positive product units (`dairy-operations.ts:306-325`). `cool_tank` pays 900¢ to utilities and writes `tankTempC: 3`; `service_cooler` pays 4,500¢ to repairs and writes `cooler.capacityCPerTick = servicedCoolerCapacityCPerTick(ambient)` with `working: true` (`animal-care.ts:1264-1335`). `calibrate_equipment` with a valid kind stamps `calibrationDays[kind]` and consumes worker-hours; with no kind it calls `withRecomputedResale(candidate, condition + 1)` for free (`machinery-logistics.ts:64-90`).

**Engine mutation.** Every tick `nextTankTempC` moves stored temperature: passive ambient gain + failure rise − cooler removal, clamped to `[3, ambient]` (`dairy-operations.ts:106-147`). `tankDumpShare` grades 0/fractional/1 (`:248-261`). At night with share ≥1, the herd's `productUnits` is zeroed (`livestock-tick.ts:1153`); below 1, per-head production is multiplied by `(1 - share)` (`livestock-tick-helpers.ts:528`). Sales apply `milkSpoilageShare` to revenue (`registry-livestock-sales.ts:790-794`). No thermostat field exists on machine or herd, so calibration has nothing to adjust.

**Scheduler / Night caller.** `applyCalibrationConsequences` runs in `createMachinerySystem` every tick (`machinery-system.ts:297`) but only for `active` orders with progress and a `calibrationDays` seam (`:628-644`); `runScheduledMaintenance` and cold/lay-up follow at night (`:301-309`). The dairy tick runs in the `livestock` system earlier in `CANONICAL_SYSTEM_ORDER` (`tick.ts:26-43`).

**Persisted state + invariants.** `herd.tankTempC`, `herd.cooler`, `machine.calibrationDays` persist. Invariants check ledger/cash and machine id uniqueness; no invariant enforces a thermostat setting or a tank temperature bound beyond the engine clamp (`invariants.ts`, `invariants-livestock.ts:262-273`).

**Observation / alert.** `get_dairy_status` publishes `tankTempC`, cooler, `requiredCapacityCPerTick`, `holdsTarget`, graded `dumpShare` (`animal-care.ts:1337-1350`); `get_machinery_status` publishes `calibrationDays` (`machinery.ts:288`). Warm-tank alert at `observe-alerts.ts:998-1005`.

**Ledger / NAV settlement.** `cool_tank` posts `utilities` debit / `cash` credit; `service_cooler` posts `repairs` debit / `cash` credit (`animal-care.ts:1272-1308`). No energy bill is posted for passive cooling itself. `calibrate_equipment` kind path posts worker pay; kind-less +1 condition changes machine resale/NAV via `withRecomputedResale`.

**Evidence class:** `source-verified` throughout; no `runtime-probed` evidence.

## Findings

- **BT-06 (High)** — no thermostat calibration seam. Fix: add `'thermostat'` to `CALIBRATION_KINDS` and `CALIBRATION_INTERVAL_DAYS` (`calibration.ts:35-63`), expose `calibrate_equipment kind=thermostat` on the tank, persist `machine.calibrationDays.thermostat`, and consume it in `applyCalibrationConsequences` (`machinery-system.ts:620-715`) to drift `cooler.capacityCPerTick` or target; price the routine like other kinds instead of the free kind-less +1 touch-up (`machinery-logistics.ts:64-75`).
- **BT-05 (cross-stage, High)** — kind-less calibration is a free +1 condition with no cash/ labour, unlike other kinds.
- **BT-07 (cross-stage, High)** — observation dumpShare contradicts the graded engine share.

## Regression scenarios

| Finding | Positive scenario | Negative scenario |
|---|---|---|
| BT-06 | Calibrate thermostat on day 1; capacity holds target at ambient 28 °C; let it lapse past interval and capacity drifts down, warm tank dumps more; `calibrate_equipment kind=thermostat` is accepted. | Current: `kind: 'thermostat'` returns `VALIDATION_ERROR` listing four valid kinds; `calibrate_equipment` with no kind silently adds +1 condition to the tank. |
| Core thresholds | From 3 °C with no cooler failure and ambient 20 °C, tank holds ≤4 °C and no dump; from 8 °C with failure, next tick reaches 9 °C and night zeroes held milk. | A caller sends `tankTempC: 3` while the herd is actually at 8 °C; engine still dumps (caller label ignored). |
