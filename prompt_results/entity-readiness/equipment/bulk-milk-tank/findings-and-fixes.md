# Findings and fixes — bulk milk tank (`bulk_tank`)

All findings are **source-verified** from current `src/` unless labeled otherwise. No runtime probe was run; no runtime success is claimed. Severity: Critical (core-loop blocker / state corruption / money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material agent friction), Low (localized schema/document drift).

**Counts: 2 Critical · 6 High · 5 Medium · 1 Low.**

| ID | Severity | One-line finding |
|---|---|---|
| BT-01 | Critical | The `bulk_tank` machine is absent from the dairy cold chain; condition, grounding and repair never touch milk |
| BT-02 | Critical | No `milk_storage` operation, no 2,000 L cap, no full-tank block, no milk pickup gate |
| BT-03 | High | Leased tank is never returned and `leased: true` is never persisted, so the auction guard is dead |
| BT-04 | High | Dumped milk is removed from the herd accumulator but never posted as a ledger loss |
| BT-05 | High | `schedule_maintenance` quotes 2%+12,000¢ but Night charges condition-gain × full value |
| BT-06 | High | No thermostat calibration seam (`CALIBRATION_KINDS` excludes it; kind-less calibration is a free +1 condition) |
| BT-07 | High | Observation reports binary `dumpShare` at >3 °C and points the warm-tank alert at the wrong tool |
| BT-08 | High | Cooler-failure event is 0.02/yr for 2 ticks — effectively unreachable in a normal 365-day run |
| BT-09 | Medium | Provider schemas omit handler keys (`buy_machine` options; `lay_up_machine` `machine_id`) |
| BT-10 | Medium | Yard repair skill ≥0.5 / 4 crew-hours bypassed for owner or omitted worker |
| BT-11 | Medium | Auction "age" is derived from engine hours, distorting tank resale |
| BT-12 | Medium | Cold-start/cold-exposure branches are fuel-regime-only, so lay-up buys no tank protection |
| BT-13 | Medium | Service is manual-only; 100 h/500 km due thresholds are advisory readouts |
| BT-14 | Low | No specialist-domain availability gate on T1 `construct` acquisition |

---

### BT-01 — Critical — bulk tank machine is disconnected from milk cooling

**Evidence (source-verified).** `bulk_tank` appears in source only at `src/farmbench/catalog/data/equipment.json:854-879`. Cooling derives from `herd.tankTempC`/`herd.cooler` (`src/farmbench/engine/dairy-operations.ts:148-154,222-245,274-292`) via `createLivestockSystem` (`src/farmbench/engine/livestock.ts:361-365`; `src/farmbench/engine/livestock-tick.ts:992-1005`). `collect` gates on `milking_parlor`/robot (`src/farmbench/tools/livestock/registry-livestock.ts:723-743`). `machineWorkRateFactor` (`src/farmbench/engine/machinery.ts:214-221`) is consumed only by `src/farmbench/engine/scheduler/index.ts`; `machineGrounded` only by scheduler/capability/activation; neither appears in dairy code. Repair's `outOfService` (`src/farmbench/tools/registry/machinery-repair.ts:217-233`) never disables cooling.
**Fix.** Add a persisted `tankMachineId` to the dairy herd; in `coolerForHerd`/`dairyTankTick`, derive `working` and capacity from the bound machine (`machineDelivered`, `machineGrounded`, `outOfService`, `machineWorkRateFactor(condition)`); require a delivered, serviceable tank in `collectLivestock` with code `COOLER_UNAVAILABLE` and `enablingTool: 'buy_machine'`/`'repair_machine'`.
**Positive regression.** Buy and deliver a tank, bind to herd H: milk cools; ground it (condition 35) → cooler `working:false`, milk warms and dumps; repair → cooling resumes.
**Negative regression.** Sell or ground the tank and verify `collect` is rejected and tank temperature rises; without the fix, both are unchanged.

### BT-02 — Critical — 2,000 L capacity and pickup gate do not exist

**Evidence.** `EQUIPMENT_OPERATIONS` has `construct` but no `milk_storage` (`src/farmbench/catalog/equipment.ts:8-29`); no `milk_storage` token in `src/`. `storageCapacityAvailable` (`src/farmbench/engine/storage-logistics.ts:229-234`) is called only by grain storage tools (`src/farmbench/tools/registry/storage.ts:711,717,1128,1156`). `herd.productUnits` has only a non-negative invariant (`src/farmbench/engine/state/invariants-livestock.ts:262-273`). No milk pickup tool exists.
**Fix.** Add a `tankCapacityL` seam sourced from the bound tank catalog; cap `productUnitsPerHead` (`src/farmbench/engine/livestock-tick-helpers.ts:511-539`) and `collectLivestock` (`registry-livestock.ts:744-752`), returning `TANK_FULL` with an actionable enabling tool; reuse `storageCapacityAvailable` for milk; add a pickup/collect scheduling tool so volume can be drawn down.
**Positive regression.** At 1,950 L a 100 L delivery stores only 50 L; at 2,000 L collect rejects with `TANK_FULL` and no phantom milk is minted.
**Negative regression.** Force 2,500 L in a day and assert held volume never exceeds 2,000; currently it does.

### BT-03 — High — lease never returned; `leased` flag never persisted

**Evidence.** `lease_machine` builds the machine with `purchaseCostCents:0`, `resaleValueCents:0`, `fullConditionValueCents:0` and no `leased` field (`src/farmbench/tools/registry/machinery.ts:785-811`). `machineryLeaseNight` only posts rent and removes scheduled items (`src/farmbench/engine/finance/obligations-night.ts:335-382`). `list_machine_auction` checks `machine.leased === true` (`src/farmbench/tools/registry/machinery-auction.ts:44-50`) — a flag never written.
**Fix.** Stamp `leased: true` and `leaseExpiryYearIndex/Day` on the machine at `machinery.ts:785-811`; in `machineryLeaseNight`, remove the machine and emit a return notice at expiry; keep the auction guard.
**Positive regression.** Lease on day 1; after the 12-month term the machine is removed, rent stops, and auction refuses it with `LEASED_MACHINE`.
**Negative regression.** Verify no lease path leaves a machine in the fleet past expiry; currently it always does.

### BT-04 — High — dumped milk has no ledger loss

**Evidence.** Night full dump sets `productUnits: 0` (`src/farmbench/engine/livestock-tick.ts:1153`); the uncovered cooler emergency does the same (`src/farmbench/tools/registry/labor.ts:1287-1296`); sale-side spoilage only discounts revenue (`src/farmbench/tools/livestock/registry-livestock-sales.ts:790-794`). No `losses` posting in any dump path.
**Fix.** In `finalizeHerdTick` and the uncovered cooler branch, compute the foregone engine quote for dumped units and post a balanced `losses` debit / sales-revenue credit via `applyEffects`, never crediting cash.
**Positive regression.** Force a 9 °C night with 1,200 L held: `productUnits=0` and a `losses` entry equals the quoted foregone value; cash unchanged.
**Negative regression.** Assert every dump path produces exactly one loss line; currently zero.

### BT-05 — High — maintenance quote ≠ Night charge

**Evidence.** `schedule_maintenance` reports `machineMaintenanceCostCents(machine)` = 2% of value + 12,000¢ (`src/farmbench/tools/registry/machinery.ts:665-675`; `src/farmbench/engine/machinery.ts:166-172`). `runScheduledMaintenance` charges `max(repairQuoteCents(fullValue, 100-condition) + 12,000, machineMaintenanceCostCents(machine))` (`src/farmbench/engine/machinery-system.ts:1151-1164`): 122,000¢ at condition 95, ~1.1M¢ at condition 50 for a 2.2M¢ tank.
**Fix.** Charge exactly `machineMaintenanceCostCents(machine)` in `runScheduledMaintenance`, or report the same condition-gain formula in the tool's `data.costCents`.
**Positive regression.** `schedule_maintenance data.costCents` equals the `repairs` debit at the following Night for conditions 95, 70 and 50.
**Negative regression.** Sum quoted costs across a year and compare to ledger `repairs`: currently divergent.

### BT-06 — High — no thermostat calibration seam

**Evidence.** `CALIBRATION_KINDS = ['planter','sprayer','combine','tyres']` and intervals 365/180/365/365 (`src/farmbench/engine/calibration.ts:35-40,56-63`). `applyCalibrationConsequences` handles sprayer/planter/tyres only (`src/farmbench/engine/machinery-system.ts:620-715`). `calibrate_equipment` rejects other kinds and gives a free `+1` condition with no kind (`src/farmbench/tools/registry/machinery-logistics.ts:44-90`).
**Fix.** Add `thermostat` kind + interval, expose `calibrate_equipment kind=thermostat` priced like other kinds, persist `calibrationDays.thermostat`, and consume it in `applyCalibrationConsequences` to drift cooler capacity/target; remove the free kind-less +1 touch-up.
**Positive regression.** Calibrated thermostat holds 3 °C at ambient 28 °C; lapsed calibration drifts capacity and warms the tank; a paid calibration restores it.
**Negative regression.** `kind='thermostat'` currently fails validation; kind-less call adds condition for free.

### BT-07 — High — observation dumpShare and enabling tool wrong

**Evidence.** `observe-views.ts:1695-1696` reports `dumpShare: tankTemp>3 || cooler off ? 1 : 0`; engine `tankDumpShare` is graded 0 at ≤4 °C, fractional to 9 °C, 1 at ≥9 °C (`dairy-operations.ts:248-261`). Warm-tank alert message says "call cool_tank" but sets `enablingTool: 'manage_livestock'` (`observe-alerts.ts:998-1005`); `cool_tank` lives on `manage_dairy` (`animal-care.ts:1264`).
**Fix.** Import and call `tankDumpShare` in `observe-views.ts`; set `enablingTool: 'manage_dairy'` and add a `manage_dairy action=cool_tank` hint; assert with the enabling-tool integrity check.
**Positive regression.** At 5 °C, observation, `get_dairy_status` and engine share all ≈0.14; the alert names `manage_dairy`.
**Negative regression.** Current observation says 1 and the named tool has no such action.

### BT-08 — High — cooler-failure event effectively unreachable

**Evidence.** `events.json:113-119`: `annual_probability: 0.02`, `duration_ticks: 2`. Source arithmetic: ~98% of 365-day seeds see no failure, so the +3 °C/tick path and `COOLER_FAILURE` notice rarely execute.
**Fix.** Raise the catalog rate to a reachable band or add a scenario/run-config flag that forces the event for regression; document the honest rate otherwise.
**Positive regression.** Across a fixed seed set, a measurable fraction of runs emit `COOLER_FAILURE` and warm the tank.
**Negative regression.** Current 0.02/yr means the advertised failure is not exercised in most single-year audits.

### BT-09 — Medium — handler keys missing from provider-facing schemas

**Evidence.** `buy_machine`/`lease_machine` handlers read `options`/`optionIds`/`option_ids` (`src/farmbench/tools/registry/machinery.ts:141,344,713`) but the generated closed schema keys in `input-schema-fallbacks.json` omit them. `lay_up_machine` hand-written schema has only `machineId` (`machinery-logistics.ts:714-720`) while the handler accepts `machine_id` (`:723`). Dispatcher validation uses the broad `validationInputSchema` (`src/farmbench/runner/tool-validation.ts:54`), so the gap is provider-visible only.
**Fix.** Add the missing keys to the JSON fallback table and to `lay_up_machine.inputSchema`; regenerate exported schemas.
**Positive regression.** `exportToolSchemas()` includes `options` for buy/lease and `machine_id` for lay-up; native calls with snake_case validate.
**Negative regression.** Current provider schema rejects these arguments while handlers would accept them.

### BT-10 — Medium — yard repair skill/hour gate bypassed for owner

**Evidence.** Skill floor and 4 crew-hours apply only when `workerId` names a hired hand (`machinery-repair.ts:94-116,203-216`); omitted/`W-owner` path still gets half-cash pricing (`:193-196`).
**Fix.** Resolve owner skill from state (or price owner hours) before granting the yard discount; apply the same 4-hour labor charge to the owner path.
**Positive regression.** Yard repair with skill 0.3 is refused or charged full cash; owner path books 4 hours.
**Negative regression.** Current omission of `workerId` grants half cash with no skill check and no hours.

### BT-11 — Medium — auction age from engine hours

**Evidence.** `machineAgeYears(engineHours) = floor(engineHours/1000)` (`machinery.ts:1130-1136`); new tank hours 0 → age 0 forever, used tank hours 2,000 → age 2 immediately (`machinery.ts:435`); feeds `auctionRealisedGrossCents` 4%/yr with 0.4 floor (`machinery.ts:1226-1229`).
**Fix.** Persist acquisition year/day on purchase/lease and compute true calendar age; keep hours depreciation as a separate factor.
**Positive regression.** A used tank bought this year has 0 calendar years of age depreciation; a new tank held 2 years has 8%.
**Negative regression.** Current used tank loses 8% immediately and new tank never ages.

### BT-12 — Medium — cold-start/exposure unreachable for a fuel-less tank

**Evidence.** `applyMachineColdExposure` returns unchanged when `machine.fuelTankL === undefined` (`machinery-system.ts:1086-1087`); coldRisk is gated on `fuelTankL > 0` (`:182-185`); bulk tank catalog `fuel_capacity_l: null` (`equipment.json:878`) and `fuelCapacityFor` returns null (`machinery-system.ts:407-413`).
**Fix.** Drive cold exposure/start risk from the bound tank's stored temperature and environment (cooler off + freeze → tank/milk loss), not from the fuel regime; make the lay-up benefit conditional on that seam.
**Positive regression.** An unlaid tank with cooler off in a freeze loses condition/milk and raises an enabling alert; laying it up prevents this.
**Negative regression.** Current: laid and unlaid tanks are both skipped, but 8,500¢ still posts.

### BT-13 — Medium — service due thresholds advisory only

**Evidence.** `MACHINE_SERVICE_INTERVAL_HOURS=100` and `machineHoursUntilService` (`machinery.ts:151-163`), `MACHINE_SERVICE_DISTANCE_KM=500` (`:338`, only for trucks under `realism_v1` at `:1375-1389`); `runScheduledMaintenance` runs only when `maintenanceScheduled === true` (`machinery-system.ts:1141-1145`).
**Fix.** Auto-flag service due at 100 h (or 500 km where applicable) and emit an alert naming `schedule_maintenance`/`manage_shop maintenanceDue`.
**Positive regression.** At 100 h an alert appears and `schedule_maintenance` is reachable without manual bookkeeping.
**Negative regression.** Current hours can pass 100 with no due trigger for a tank.

### BT-14 — Low — no specialist-domain acquisition gate

**Evidence.** `buy_machine`/`lease_machine`/`configure_machine` declare no `available` predicate (`src/farmbench/tools/registry/machinery.ts:309,683`; `machinery-configure.ts:19-28`); `availableToolsForState` only filters declared predicates (`registry.ts:498-517`). The tank is `kind: specialist, tier: T1` (`equipment.json:856-857`).
**Fix.** Add an availability predicate or handler gate requiring the relevant specialist qualification, with a specific rejection code and enabling tool.
**Positive regression.** An unqualified agent is rejected with `SPECIALIST_REQUIRED` naming the enabling tool.
**Negative regression.** Current unqualified agent buys the specialist T1 asset without a role check.

---

## Priority order for remediation

1. **BT-01 + BT-02** — bind the tank to the herd and enforce 2,000 L; without these the entity has no core loop.
2. **BT-04 + BT-05** — make dumps and maintenance financially truthful before any profitability claim.
3. **BT-03 + BT-06 + BT-07 + BT-08** — close the lease, calibration, observation and failure-reachability gaps.
4. **BT-09…BT-14** — schema/parameter polish and threshold wiring.

No source, test, catalog, config or `lat.md/` file was modified by this audit.
