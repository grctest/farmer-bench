# Findings and fixes — combine (class 9)

Ranked Critical / High / Medium / Low. Every finding names an exact source symbol to change and gives a positive (mechanic works) and negative (mechanic cannot be faked/bypassed) regression scenario. All findings are `source-verified`; none were runtime-probed.

Counts: **Critical 0 · High 2 · Medium 3 · Low 2**.

---

## CC9-001 — High — Published combine setting windows and calibration base-loss clearing are dead on the public harvest path

**Evidence.** `engine/machinery.ts:1033-1099` defines `COMBINE_SETTING_WINDOWS`, `combineRotorLossPct` (base 2%, +1 per out-of-window concave/fan, +1.5/kph over 8, cap 12%) and `crackedGrainDockPct` (cap 4%). `engine/machinery-system.ts:736-824` `applyCombineLoss` is invoked each tick (`:298`) and would apply them at settlement, clearing the base when `calibrationOverdue('combine')` is false (`:785-789`). But `engine/crop-completion.ts:1162` always passes `combineLossApplied: true` to `harvestToInventory`, which stamps the seam (`engine/harvest.ts:469-471`), and `applyCombineLoss` skips any lot with `hasCombineLossApplied(lot)` (`machinery-system.ts:796`). The live loss is `engine/harvest.ts:189-239` `combineLossFromSettings`, with different thresholds (speed >7 kph, concave >20 mm, fan <600/>1300, sieve, no 2% base, no calibration term). `calibrate_equipment kind=combine` (`tools/registry/machinery-logistics.ts:41-179`) only stamps `calibrationDays.combine` and affects fuel (`calibration.ts:257-266`), never graded bushels.

**Impact.** "Calibrate to clear the 2% base rotor loss", concave 4–20 mm / fan 600–1200 rpm / speed ≤8 kph are materially misleading; an agent optimizing to the published windows gets no NAV benefit. A fast pass does lose bushels, but under undisclosed thresholds.

**Fix.** In `engine/crop-completion.ts:995-999,1148,1152-1166`, stop stamping `combineLossApplied: true` when the harvest machine is a regime combine; let `engine/machinery-system.ts#applyCombineLoss` be the single settlement writer of rotor/cracked loss, using `engine/machinery.ts#combineRotorLossPct`/`#crackedGrainDockPct` and the `calibrationOverdue('combine')` base clearing. Delete or demote the duplicate `engine/harvest.ts#combineLossFromSettings` call from the live path. If the two models must coexist, define one canonical loss function in `engine/machinery.ts` and have both callers use it.

- **Positive regression:** calibrate a combine (kind `combine`), run a harvest order with concave 12 mm / fan 900 rpm / speed 7 kph; assert graded lot quantity equals the uncalibrated base loss (2%) being removed and `COMBINE_SETTINGS_LOSS` notice emitted; then set speed 12 kph and assert the +6 pt (12−8)×1.5 cap penalty reaches `lot.valueCents`.
- **Negative regression:** a caller cannot pass a `lossPct`/`dockPct` argument to reduce loss; `calibrate_equipment` with an unknown kind or a stale (365+ day) calibration must restore the base loss; a second call must not double-apply loss to the same lot (`hasCombineLossApplied` still guards).

---

## CC9-002 — High — 420 bu grain tank and `unload_grain` are catalog-only; no tank state, no tool, no tank-full gate

**Evidence.** `catalog/data/equipment.json:233,238` declares `grain_tank_bu: 420` and `unload_grain` capability; `catalog/equipment.ts:18` and `engine/scheduler/work-orders.ts:25` list the operation string. No `grainTank*` state exists in `src/farmbench/engine` or `src/farmbench/tools`; no tool named `unload_grain` is registered; `tools/registry/storage.ts:1047` `store_grain` is a generic inventory lot → bin action. Harvest mints a graded lot directly (`engine/crop-completion.ts:1152`, `engine/harvest.ts:418-476`), so a larger tank never buffers an unload.

**Impact.** Stages 2, 5, 9 and 11 advertise a tank-full gate and an actionable unload path that do not exist; the "420 bu per load" cadence is cosmetic.

**Fix.** Add `grainTankBu`/`grainTankCapacityBu` to the machine seam in `engine/state/land-state.ts` with bounds in `engine/state/invariants-foundation.ts`; accumulate bushels in `engine/crop-completion.ts#applyCropWorkOrderCompletion`; gate order activation at `engine/scheduler/machine-capability.ts#machineCapabilityVerdict` with a specific `GRAIN_TANK_FULL` code; register an `unload_grain` entry in `tools/registry/machinery-logistics.ts` that moves bushels to a truck/bin lot subject to `engine/storage-logistics.ts#storageCapacityAvailable`, and emit an observation alert naming that tool.

- **Positive regression:** fill the 420 bu tank over successive passes, assert the next pass is refused with `GRAIN_TANK_FULL`, call `unload_grain` into a truck/bin and assert the pass resumes; assert `combine_class7` (350 bu) fills sooner than `combine_class9` under identical acres.
- **Negative regression:** an agent cannot unload more bushels than the tank holds or into a full bin; no lot appears unless a committed harvest ran; a rejected unload leaves tank, inventory and ledger unchanged.

---

## CC9-003 — Medium — Rock-ingestion downtime sets `readyTick` without `outOfService`, so the 2-day stop never grounds the combine

**Evidence.** `engine/harvest.ts:357-374` `applyHarvestDowntime` writes only `readyTick: Math.max(machine.readyTick ?? 0, readyTick)`; it does not set `outOfService: true`. `engine/machinery-system.ts:493-533` `completeReadyRepairs` only considers machines with `outOfService === true`, and `engine/scheduler/machine-capability.ts:74-92` gates work on `outOfService`/condition/grounding — none consult `readyTick` alone. The 25,000¢ cash/NAV hit is posted at `engine/crop-completion.ts:1336-1347`.

**Impact.** The advertised 2-day rock-ingestion downtime is cosmetic; work continues while the machine is supposedly down.

**Fix.** In `engine/harvest.ts#applyHarvestDowntime`, set `outOfService: true` alongside `readyTick` and stamp a `partsStatus`/`workshopJobId`, so `completeReadyRepairs` and `machineCapabilityVerdict` honor it; alternatively add a `readyTick` check to both consumers.

- **Positive regression:** harvest a stony field with no rock trap; assert `outOfService === true`, `readyTick ≈ tick+8`, bound orders paused, and the machine becomes bindable only after the ready tick.
- **Negative regression:** an engaged rock trap yields zero damage and zero downtime; a rejected/rolled-back harvest leaves `outOfService` unchanged.

---

## CC9-004 — Medium — 500 km service trigger and `machineServiceOverdue` are unwired

**Evidence.** `engine/machinery.ts:338` `MACHINE_SERVICE_DISTANCE_KM = 500` and `:406-408` `machineServiceOverdue` have no callers (source-wide search). `engine/machinery.ts:1375-1390` `recordMachineDistanceKm` is a no-op unless `rulesetId === 'realism_v1'`, and `engine/machinery-system.ts:973-988` only accumulates distance in that ruleset. The default `standard` ruleset (`README.md:13`) never records km. Only 100 engine-hours are read out (`tools/registry/machinery.ts:245-246`), and service occurs only when the agent explicitly calls `schedule_maintenance`.

**Impact.** "Service every 100 engine-hours or 500 km" is half-implemented in the default ruleset; a distance-driven service obligation never arises.

**Fix.** Either wire `machineServiceOverdue` into `engine/machinery-system.ts#runScheduledMaintenance` / activation so the 500 km arm exists under `standard` (make `applyMachineOdometer` accumulate km in all rulesets, with the standard hash/comparability consequence documented), or remove/correct the 500 km claim from `lat.md/machinery-labor.md` and label the distance arm explicitly as `realism_v1`-only.

- **Positive regression:** in a standard run, accumulate ≥500 km via field work and assert a service-due flag/notice appears without an explicit schedule call; in `realism_v1`, assert both arms (100 h, 500 km) fire once.
- **Negative regression:** a machine below both thresholds never triggers service; calling `schedule_maintenance` twice returns `MAINTENANCE_ALREADY_SCHEDULED` and posts cost once.

---

## CC9-005 — Medium — Header-switch hours are computed but only switch distance is charged

**Evidence.** `engine/machinery.ts:431-436,514-523` computes `switchHours` (1 h for a header change) and `switchKm = switchHours × 8 kph`. `tools/registry/machinery-configure.ts:366-391` adds only `switchKm` to the bound order's `totalDistanceKm`/`remainingDistanceKm`; no hours are deducted or reported as consumed, and with no bound order the result is `plannedOnly: true` (`:418-420`).

**Impact.** The advertised 1-hour header-switch cost does not reduce work capacity; only extra travel distance is persisted.

**Fix.** In `tools/registry/machinery-configure.ts#configureMachineToolEntry`, when a bound order exists, deduct `check.switchHours` from the order's remaining work (e.g. reduce `remainingDistanceKm` by the equivalent at its area rate, or add an explicit `switchHoursSpent` seam consumed by `engine/scheduler/capacity.ts`); keep the unbound case as a planning preview.

- **Positive regression:** bind a header to an active harvest order, switch headers, assert 1 h of capacity/remaining work is consumed and 8 km added; a no-change configure consumes zero.
- **Negative regression:** switching with no bound order changes no work order; repeated identical switches (no actual change) produce `attachChanged:false`, `headerChanged:false`.

---

## CC9-006 — Low — Priced 18% `headerMismatchOutcome` loss is unreachable via public tools

**Evidence.** `engine/harvest.ts:263-294` prices 18% loss + 5% dockage for a mismatched header; `harvestToInventory` applies it only when `effectData.headerMismatch === true` (`:430-437`), read from the order effect at `engine/crop-completion.ts:1161`. But `tools/registry-work-order-harvest.ts:144` `headerMismatchAtOrder` refuses a mismatched requested header at creation, and `engine/scheduler/machine-capability.ts:169-200` refuses at activation with `IMPLEMENT_INCOMPATIBLE` (the 18% figure appears only in the rejection `data`).

**Impact.** The documented 18% mismatch loss never reaches a graded lot; the implementation fails closed earlier, which is safer but diverges from the prompt's stated behavior.

**Fix.** Decide one contract: either keep fail-closed and remove/deprecate the `headerMismatch` branch in `engine/harvest.ts#harvestToInventory` plus its documentation, or permit a explicitly-overridden mismatched pass and ensure `effectData.headerMismatch` is set through a validated, disclosed override that applies exactly one 18% loss.

- **Positive regression:** an explicitly authorized mismatched-header pass produces a lot with exactly 18% fewer bushels and the dockage applied once.
- **Negative regression:** an unauthorized mismatched header is rejected at creation and activation with `IMPLEMENT_INCOMPATIBLE`, mints no lot and consumes no hours/cash; no double loss.

---

## CC9-007 — Low — `applyCombineLoss` gates on a machine `combineSettings` seam no tool writes

**Evidence.** `engine/machinery-system.ts:751-757` proceeds only when `machine.calibrationDays !== undefined || machine.combineSettings !== undefined`. `machine.combineSettings` is referenced only in `machinery.ts`/`machinery-system.ts`/invariants (`engine/state/land-state.ts:59` declares it); no handler writes it (source-wide search). Settings live on `order.effectData` instead (`tools/registry-work-order-harvest.ts:220-228`).

**Impact.** A combine with machine-stored settings is unreachable; the published per-machine calibration/setup seam is inert even if CC9-001 is repaired.

**Fix.** In `tools/registry/machinery-configure.ts#configureMachineToolEntry`, accept combine setting keys (`cylinderConcaveMm`, `fanRpm`, `groundSpeedKph`, `rotorSpeedRpm`, `sieveOpeningMm`) with the same bounds as `tools/registry-work-order-harvest.ts:182-218` and stamp `machine.combineSettings`; then have `applyCombineLoss` read those values as the machine default with order `effectData` overriding.

- **Positive regression:** configure a combine's settings once, then run harvest orders without restating settings and assert the loss/notice reflects the stored windows.
- **Negative regression:** out-of-bound settings are rejected with `VALIDATION_ERROR` and leave `combineSettings` untouched; per-order settings still override machine defaults without double counting.
