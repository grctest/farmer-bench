# Findings and fixes — mechanical weeder

Ranking: **Critical** = core-loop blocker / state corruption / harness crash / money mint; **High** = advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

All evidence is **source-verified (SV)** unless marked committed-artifact (CA). No runtime probes were run.

## Summary

| ID | Severity | One-line finding |
|---|---|---|
| MW-25-01 | Critical | `calibrate_equipment` with no `kind` freely adds +1 condition per call, minting NAV |
| MW-25-02 | High | `weed` binding uses catalog-wide capability; the owned/attached weeder is not required |
| MW-25-03 | High | `laidUp` is never cleared, giving permanent cold-soak immunity and no un-lay path |
| MW-25-04 | High | Diesel cash expense is posted twice and implements accrue a phantom 12 L/h burn |
| MW-25-05 | Medium | Cold-start risk is stored as 0.25 but the alert requires ≥25, so it never fires |
| MW-25-06 | Low | `buy_machine`/`lease_machine` provider schemas omit `options`/`optionIds` |
| MW-25-07 | Medium | Attach/travel charges only order distance; the 0.5 h is never booked |
| MW-25-08 | Medium | Work-order width/speed are caller defaults, and weeder condition never scales a tractor-bound pass |
| MW-25-09 | Medium | `buildObservation` omits weed pressure/seedbank and trafficability reason |
| MW-25-10 | Medium | 500 km service leg has no live caller; maintenance runs only when explicitly scheduled |
| MW-25-11 | Medium | `repairValueGainCents`/`netNavCents` use an unhaircut basis and overstate NAV gain |
| MW-25-12 | Medium | Compact observation reads non-existent `fuelL`/`reserveL` keys |
| MW-25-13 | Medium | Mechanical weeding never reduces the spray-derived resistance state |
| MW-25-14 | Low | A clean field is not refused; the agent pays 800¢/acre for no weed change |
| MW-25-15 | Low | Auction `reserveMet` data field uses net proceeds while settlement gates on gross |
| MW-25-16 | Low | No weeder-specific fixed-seed counterfactual lens exists |
| MW-25-17 | Low | Factory-option price on `configure_machine` does not raise the machine's value basis |

Counts: **Critical 1, High 3, Medium 8, Low 5**.

---

### MW-25-01 — Critical — Free condition increment is a NAV mint

- **Where**: `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry` (64-75). `withRecomputedResale` (`src/farmbench/engine/machinery.ts:286-298`) recomputes `resaleValueCents`; `scoreFarmRun` (`src/farmbench/engine/scoring.ts:461-464`) sums it. Dispatcher idempotency is scoped by round/phase/day (`src/farmbench/runner/dispatcher.ts#idempotencyKey`, 774-793), so the increment is available every interactive round.
- **Why Critical**: no cash, labour, parts, day or dedupe cost; repeating the call on a used weeder drives condition 58→100 and raises NAV by thousands of cents per call without an offsetting posting.
- **Fix**: in `calibrateToolEntry.invoke`, reject an empty/missing `kind` with `VALIDATION_ERROR` naming valid kinds; alternatively require a `workerId` and post a priced calibration fee before calling `withRecomputedResale`, with a per-machine-per-year stamp. Keep the kind-based branch as the only condition-neutral calibration path.
- **Positive regression**: with `kind: 'tyres'`, `calibrationDays.tyres` is stamped, worker hours are consumed and condition is unchanged; a second identical call in a later round is idempotent per year.
- **Negative regression**: N calls to `calibrate_equipment` without `kind` leave `machine.condition`, `resaleValueCents` and NAV unchanged and return a specific rejection code.

### MW-25-02 — High — `weed` work orders do not require the owned weeder

- **Where**: `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` (107-140) builds `fleetCaps` from *all catalog machines* and enforces bound-implement capability only for `spray`/`harvest`. `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` (1055-1059) defaults `tool = 'weeder'` when `configuredAttachmentId` is empty.
- **Why High**: a tractor with no weeder attached can complete a `weed` pass and collect the weed-control benefit; the advertised "compatible 75 hp tractor with the 6.1 m weeder" gate is not enforced at binding.
- **Fix**: in `machineCapabilityVerdict`, replace the catalog-wide `fleetCaps.has(order.operation)` test with a check that the bound machine's `equipmentId` or `order.configuredAttachmentId` resolves to a catalog entry whose `capabilities` include the operation; for tractor-mounted implements, also require `required_power_hp <= tractor.power_hp` using the bound tractor's catalog row. Apply to `weed` as well as `spray`/`harvest`.
- **Positive regression**: a 75 hp tractor bound with `mechanical_weeder` attached activates and completes a `weed` order; a too-low-power tractor gets `IMPLEMENT_INCOMPATIBLE`.
- **Negative regression**: a tractor with no `weed`-capable implement in its attachment/configure seam cannot activate a `weed` order (`NO_CAPABLE_EQUIPMENT`), and no weed charge or seedbank change posts.

### MW-25-03 — High — `laidUp` has no clear path

- **Where**: `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` (1030-1041) sets `laidUp`; `applyMachineColdExposure` (1088-1090) reads it. Source-wide scan finds no writer that clears it. `src/farmbench/engine/observe-alerts.ts:934-936` advertises `lay_up_machine` as the enabling tool for an already laid-up machine.
- **Why High**: the machine is permanently immune to cold exposure across years, and the documented un-lay transition does not exist; a laid-up weeder cannot be used productively without a new season/asset.
- **Fix**: add a `spring_unlay` action to `layUpToolEntry` (or to `createMachinerySystem`'s Night lay-up pass) that clears `laidUp`, `layUpRequested`, `layUpYearIndex`, `layUpDay` when `isFreezingSeason` is false; update the alert's enabling tool to that action and make the year rollover check require the current year.
- **Positive regression**: a laid-up machine exposed to a later non-freezing Night is automatically returned to service and resumes cold exposure the following winter.
- **Negative regression**: calling `lay_up_machine` twice in one year still returns `ALREADY_LAID_UP` and charges 8500¢ only once; no state is lost on the rejected call.

### MW-25-04 — High — Diesel cash posted twice; phantom burn for implements

- **Where**: `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry` posts `fuel_expense`/`inventory` on yard draw (369-417) and `prepaid_expenses`/`cash` on delivery (563-584); `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts` (1212-1260) posts `fuel`/`cash` for `workOrderFuelBurnL` at 1566-1585. `src/farmbench/engine/machinery-system.ts#fuelRateLPerHour` (379-398) falls back to 12 L/h when the catalog row has no `fuel_l_per_hour`, which is the case for `mechanical_weeder`.
- **Why High**: one physical litre is expensed at fill and again at burn; an implement with `fuel_capacity_l: null` is charged diesel it cannot hold, distorting weeder operating economics and cash.
- **Fix**: make `postWorkOrderCosts` the single cash-expense authority for consumed litres and stop posting `fuel_expense` in `refuel` (keep only the inventory→tank asset transfer); gate `fuelRateLPerHour`/burn on a positive on-board `fuelCapacityL` or on the tractor power unit actually bound, and skip the cash posting when no tank was drawn.
- **Positive regression**: a 10 L tractor burn against diesel bought once reduces cash by the delivered price exactly once and reduces tank/inventory by 10 L.
- **Negative regression**: a `mechanical_weeder`-only fleet completes a `weed` order with zero fuel cash posting and zero phantom litres charged.

### MW-25-05 — Medium — Cold-start alert threshold is 100× too high

- **Where**: `src/farmbench/engine/observe-alerts.ts:922` uses `(machine.coldStartRiskPct ?? 0) >= 25`; `src/farmbench/engine/machinery-system.ts:233, 251, 1114` stores the fraction `0.25`; `src/farmbench/tools/registry/machinery.ts:279-281` reports it under a `*Pct` name.
- **Why Medium**: the cold-start risk is computed and persisted but never disclosed as an alert, so the agent cannot see the summer-diesel-in-freeze penalty before working.
- **Fix**: store `coldStartRiskPct: coldRisk * 100` at all three machinery-system write sites (and the status fallback), leaving `coldStartFailureRisk` as a 0..1 probability for hazard math; keep the alert threshold at 25.
- **Positive regression**: a summer-diesel machine worked on a freezing day produces a medium `machine:cold_start:*` alert naming `refuel` and a status value of 25.
- **Negative regression**: a winter-diesel machine on the same day produces no cold-start alert and reports 0.

### MW-25-06 — Low — Acquisition schemas omit factory options

- **Where**: `src/farmbench/tools/input-schema-fallbacks.json` per-tool keys for `buy_machine`/`lease_machine` lack `options`, `optionIds`, `option_ids`, although `src/farmbench/tools/registry/machinery.ts#parseAcquisitionOptions` (141) and the lease handler (713) read them. `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` (574-590) merges only that table and `COMMON_TOOL_ARG_KEYS`; dispatch validation is broader (`src/farmbench/tools/registry.ts#validationSchemaFor`, 220-240).
- **Why Low**: native tool-callers cannot express ballast/RTK options at purchase even though handlers support them.
- **Fix**: add `options`/`optionIds`/`option_ids` to the `buy_machine` and `lease_machine` rows in `input-schema-fallbacks.json` (or to `V4_HANDLER_ARG_KEYS`), keeping `toolArgSchema` array typing.
- **Positive regression**: exported schema for `buy_machine` admits `options: ['guidance_rtk_kit']` and the handler applies the price/weight.
- **Negative regression**: an unknown option id still returns `VALIDATION_ERROR` and posts nothing.

### MW-25-07 — Medium — Attach/travel hours are not booked

- **Where**: `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` (361-390) adds only `switchKm` to an already-bound order and returns `plannedOnly: true` when no order is bound; `src/farmbench/engine/machinery.ts#checkMachineConfigure` (514-523) computes `switchHours = 0.5` but no caller charges it to labour, engine hours or order progress.
- **Why Medium**: the documented 0.5 h attach cost is invisible to capacity/economics; only the 8 kph distance is stamped.
- **Fix**: in `configureMachineToolEntry.invoke`, when a bound order exists add `switchHours` to the operator's worked hours via `updateWorkerDay` (or to `order.lastProgressHours`), and when no order exists surface the hours as a priced yard-prep posting rather than free planning data.
- **Positive regression**: attaching the weeder to a live order adds 0.5 h and 4 km to that order and accrues operator fatigue/pay.
- **Negative regression**: reconfiguring with no change (`attachChanged: false`) adds zero hours and zero distance.

### MW-25-08 — Medium — Capacity is caller-controlled, not catalog-derived

- **Where**: `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` (316-325) uses `numberArg(input, 'implementWidthM', 6)`/`speedKmh, 6` instead of the weeder's 6.1 m / 8 kph catalog values; `src/farmbench/engine/scheduler/index.ts:598-602` applies `machineWorkRateFactor` to the **bound machine**, which is the tractor when the weeder is an attachment.
- **Why Medium**: field capacity and the weeder's own condition do not govern a cultivation pass; an agent can inflate capacity with larger caller numbers.
- **Fix**: resolve the configured implement's catalog row at order creation/activation, default width/speed from `working_width_m`/`working_speed_kph`, clamp caller overrides to that row, and apply the attachment's `machineWorkRateFactor` (or a documented product of tractor and implement factors) in `runScheduler`.
- **Positive regression**: a weeder at condition 58 works at 0.86× the rate of a condition-100 weeder with the same tractor.
- **Negative regression**: an oversized `implementWidthM` argument is clamped or rejected and cannot accelerate order completion.

### MW-25-09 — Medium — Weed pressure and trafficability missing from the compact observation

- **Where**: `src/farmbench/engine/observe.ts#buildObservation` emits fuel/logistics/work-order views (127-189) but no weed field; weed state exists only in `src/farmbench/tools/registry/observability.ts:306` and `scout_field` (`field-work.ts:527-624`); trafficability reason exists in `src/farmbench/engine/soil.ts#soilTrafficabilityReason` but not in the observation.
- **Why Medium**: the agent cannot see before/after weed pressure or why a field was blocked without a separate tool call, contrary to the stage-10 contract.
- **Fix**: add a `weed` view to `buildObservation` with each field's `weedSeedbank`, `weedStageFromSeedbank`, last weeding tick and `enablingTool: 'scout_field'`/`'start_work_order'`, and include `soilTrafficabilityReason` in the field view with `enablingTool: 'manage_work_windows'`.
- **Positive regression**: after a `weed` order completes, the next observation shows a lower seedbank and a named next tool.
- **Negative regression**: a non-trafficable field's observation reports the `frozen`/`saturated` reason rather than an opaque pause.

### MW-25-10 — Medium — 500 km service and automatic due-service are absent

- **Where**: `src/farmbench/engine/machinery.ts#MACHINE_SERVICE_DISTANCE_KM` (338) and `#machineServiceOverdue` (405-408) check hours only; `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` (973-988) is `realism_v1`-only; `#runScheduledMaintenance` (1139-1235) runs only when `maintenanceScheduled === true` set by the tool (`tools/registry/machinery.ts:639-678`).
- **Why Medium**: the documented 100 h/500 km service cadence is half-wired and a due machine does not automatically enter service; wear/hazard continue past 100 h unless the agent files the tool.
- **Fix**: give `machineServiceOverdue` an odometer branch using `machine.odometerKm >= 500` (or a standard-ruleset hours-to-km proxy), and have `runScheduledMaintenance` pick up overdue machines automatically at Night while keeping explicit scheduling as an accelerator; keep a single cash posting.
- **Positive regression**: at 101 engine-hours or 500 km the machine is flagged due and Night service posts `repairs`/`cash` and resets hours.
- **Negative regression**: a machine at 99 h / 499 km is not serviced and `hoursUntilService` reports 1.

### MW-25-11 — Medium — Repair NAV readout uses an unhaircut basis

- **Where**: `src/farmbench/engine/machinery.ts#repairValueGainCents` (617-631) and `#repairNetNavCents` (633-642) call `resaleValueAtCondition`; NAV actually uses `realisticResaleValueCents`/`machine.resaleValueCents` (`machinery.ts:305-315`; `scoring.ts:461-464`). Published in `src/farmbench/tools/registry/machinery-repair.ts:275-281`.
- **Why Medium**: the agent is shown a NAV gain/cost figure larger than the scored change, which can drive bad repair decisions.
- **Fix**: compute both helpers from `realisticResaleValueCents(machine, condition)` so they share the haircut/hours basis with scoring.
- **Positive regression**: reported `netNavCents` equals the measured change in `scoreFarmRun` machinery bucket plus cash after a repair.
- **Negative regression**: a repair on a 2000 h weeder reports a non-positive net NAV change when the haircut-adjusted gain is below the cash cost.

### MW-25-12 — Medium — Observation fuel view reads non-existent keys

- **Where**: `src/farmbench/engine/observe.ts:127-145` casts machines to `{ fuelL, reserveL }`; `MachineState` stores `fuelTankL` (`src/farmbench/engine/state/land-state.ts`) and the reserve is `FUEL_TANK_RESERVE_L` (`machinery.ts:819`). `lowReserveCount` is therefore always 0.
- **Why Medium**: the compact observation under-reports fuel state; recovery depends on the separate `get_machinery_status` tool.
- **Fix**: read `machine.fuelTankL ?? 0` and the shared `FUEL_TANK_RESERVE_L`, and use `lowFuelReserveObservation` for `lowReserveCount`.
- **Positive regression**: a weeder-bound tractor with 4 L in a 5 L reserve shows `lowReserveCount: 1` and `enablingTool: 'refuel'`.
- **Negative regression**: a full tank shows `lowReserveCount: 0` and matches `get_machinery_status`.

### MW-25-13 — Medium — Cultivation does not move resistance state

- **Where**: `src/farmbench/engine/agronomy.ts:265-295` derives resistance only from completed `spray` work orders with `effectData.kind === 'spray_field'`, via `resistanceFactorAfterSpray` (`application-constraints.ts:1315+`). `applyFieldOperationCompletion` weed branch (`crop-operations.ts:1051-1090`) writes only `weedSeedbank`/`sprayDamage`.
- **Why Medium**: skipping chemical control avoids new selections but never reduces an existing resistance factor; the documented resistance-treadmill consequence of cultivation is not represented.
- **Fix**: add a persisted per-field `mechanicalResistanceRelief` (0..1) or decrement the spray-derived factor on `weed` completion, then consume it in `agronomy.ts` quality/settlement so the change reaches yield.
- **Positive regression**: after N weed passes with no spray, resistance-derived yield debit is lower than a no-weeding control on the same seed.
- **Negative regression**: a `weed` order on a clean field does not create negative resistance or free quality credit.

### MW-25-14 — Low — Clean fields are weeded and charged

- **Where**: `weedToolDecision` (`application-constraints.ts#weedToolDecision`, 714-767) treats seedbank <0.25 as `small` and allows the weeder at efficacy 1; `weedCompletionCharges` (`agronomy.ts:302-327`) charges 800¢/acre for every completed weed order regardless of initial seedbank.
- **Why Low**: the agent can pay for a no-op pass and receive an advisory "weeding pays" hint with no physical benefit.
- **Fix**: in `createOperationWorkOrder` or `applyFieldOperationCompletion`, reject a `weed` order whose field seedbank is below a published `MIN_WEED_SEEDBANK_FOR_PASS` with a specific code and `enablingTool: 'scout_field'`, and suppress the charge on that branch.
- **Positive regression**: a field with seedbank 0.30 is weeded, seedbank falls and the 800¢/acre charge posts.
- **Negative regression**: a field with seedbank 0.02 returns `WEED_PRESSURE_BELOW_THRESHOLD`, no charge, no state change.

### MW-25-15 — Low — Auction reserveMet data uses net proceeds

- **Where**: `src/farmbench/tools/registry/machinery-auction.ts:189-222` gates with `auctionHammerWithReserve` (gross vs reserve) but reports `reserveMet: auctionMeetsReserve(settlement.grossCents, listing.reservePriceCents)` at 304-306 after commission/transport.
- **Why Low**: the displayed result can say `reserveMet: false` for a sale that actually cleared the reserve; state is correct.
- **Fix**: return `hammer.reserveMet` in the success data payload (it is already computed at 189).
- **Positive regression**: a hammer above reserve settles `sold: true` with `reserveMet: true` even when net proceeds are lower than the reserve.
- **Negative regression**: a hammer below reserve still returns `not_sold` with `reserveMet: false` and no cash posting.

### MW-25-16 — Low — No weeder counterfactual lens

- **Where**: `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES` has no `mechanical_weeder`/`weeder` lens; `src/farmbench/runner/scenario-library.ts#runLensCounterfactual` runs only the 113 published lenses (CA: `lat.md/agent-readiness.md#Counterfactual lens coverage`).
- **Why Low**: entity-level economics cannot be demonstrated from the published reference; this is why the economic verdict is "Not verifiable".
- **Fix**: add a lens whose careful arm buys/leases the weeder, runs a timed weed order on a weedy field and settles, versus a control that sprays or does nothing, priced through the existing seedbank/yield/cash seams; regenerate the reference artifact via the sanctioned script.
- **Positive regression**: the lens publishes a strictly positive NAV-or-cash delta on a profitable seed with honest `seam` labeling.
- **Negative regression**: removing the weeder arm makes the lens harness fail coverage, so the seam cannot silently disappear.

### MW-25-17 — Low — Factory-option price does not raise machine value basis

- **Where**: `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` (339-359) posts `equipment`/`cash` for `optionsAdjust.priceCents` but does not update `machine.purchaseCostCents`, `fullConditionValueCents` or `resaleValueCents`; the buy path does stamp them (`tools/registry/machinery.ts:430-445`).
- **Why Low**: ballast/RTK fitted after purchase reduces cash without any NAV contribution, so the agent is punished for a value-adding configuration.
- **Fix**: in `configureMachineToolEntry.invoke`, add the option price to `purchaseCostCents` and `fullConditionValueCents` and recompute `resaleValueCents` via `withRecomputedResale` when options are actually fitted.
- **Positive regression**: fitting `guidance_rtk_kit` raises the machinery NAV bucket by the haircut-adjusted value of the option price.
- **Negative regression**: a rejected/unknown option posts no cash and leaves the value basis unchanged.
