# Findings and fixes — lime-capable spreader

Severity-ranked from current source. Findings are `source-verified` unless labelled otherwise; fixes are proposed, not applied. Regression scenarios are proposed, not executed. No dispatcher probe was run, so no `runtime-probed` result is claimed. Prior IDs preserved for traceability only: historical `M-58-2` → `LCS-001`; historical `H-58-1` → `LCS-012` (the source changed from 1095 days to 547.5 days, so the historical finding is re-derived, not copied).

**Counts:** Critical **0** · High **3** · Medium **10** · Low **2** (total 15).

## High

### LCS-001 — Lime-capability gate is caller-optional and grants full pH credit when omitted

- **Finding:** `tools/registry-work-order-lime.ts#createLimeWorkOrder:101-112,121-159,160-187` checks `kind === 'spreader'` only when the caller supplies `spreaderId`; omitting it follows the documented legacy path with `warnings:['lime_spreader_unspecified:legacy_full_credit_provisional_pending_M9_09']` and still books a `lime_soil` order. `engine/crop-operations.ts#applyLimeWorkOrder:363-369` then applies full `tonsPerAcre` pH credit. `engine/scheduler/machine-capability.ts#machineCapabilityVerdict:97-120` does not enforce `fertilize` capability on the bound machine (see `LCS-002`). Any agent can therefore obtain the full sufficiency benefit without a lime-capable spreader — an advertised prerequisite that is materially misleading and economically exploitable. Historical `M-58-2`; re-derived from current source.
- **Fix:** In `createLimeWorkOrder`, require a resolved machine whose catalog `kind === 'spreader'` and `capabilities` include `fertilize` (and whose state carries the `lime_spreader_kit` factory option); on absence either reject with `LIME_SPREADER_REQUIRED` plus `enablingTool:'buy_machine'` / `'configure_machine'`, or book at the documented ~30% surface credit (`engine/crop-operations.ts:367`). Remove the silent full-credit legacy branch and its warning-only disclosure.
- **Positive regression:** a `lime_soil` order naming the owned `lime_capable_spreader` books full pH credit and consumes the reserved lime tons.
- **Negative regression:** an `apply_lime` call with no `spreaderId` (or naming a tractor) is refused with `LIME_SPREADER_REQUIRED` and leaves state, inventory and ledger unchanged.

### LCS-002 — Activation gate never checks `fertilize` capability on the bound machine/attachment

- **Finding:** `engine/scheduler/machine-capability.ts#machineCapabilityVerdict:97-120` checks a bound implement's capabilities only for `spray` and `harvest`; `fertilize`/`lime_soil` orders pass on the fleet-wide `fleetCaps` set (which the single spreader satisfies), so a 75 hp tractor with no implement can be bound to a lime order. `tools/registry-work-order-activation.ts:142-149` calls the same gate via `resolveMachineBinding`. Combined with `LCS-001`, the lime-capable-spreader requirement is unenforced at both booking and execution.
- **Fix:** In `machineCapabilityVerdict`, extend the bound-equipment capability check to `fertilize` when `order.effectData?.kind === 'lime_soil'`; resolve `machine.attachmentId`/`machine.configure.attachmentId` against the catalog and require `kind === 'spreader'` + `fertilize` + the kit option. Return `IMPLEMENT_INCOMPATIBLE` with `reason:'lime requires a lime-capable spreader'` and an enabling tool.
- **Positive regression:** `activate_work_order` with the tractor + attached kitted spreader succeeds; condition factor and fuel/wear accrue.
- **Negative regression:** `activate_work_order` with a bare tractor (or a spreader without the kit) for a `lime_soil` order returns `IMPLEMENT_INCOMPATIBLE` and does not change the order status.

### LCS-003 — Factory-option compatibility check absent on the acquisition path

- **Finding:** `tools/registry/machinery.ts#parseAcquisitionOptions:136-166` validates only that ids exist; `resolveFactoryOptions:715-725` never checks `requiresCapability`. `buy_machine:344-354` and `lease_machine:713-725` therefore charge 60000¢ and stamp 400 kg `implementWeightKg` even when `equipmentId='utility_tractor_75'` (whose capabilities are `['transport_machine']`, `catalog/data/equipment.json`). `configure_machine` does enforce the capability (`tools/registry/machinery-configure.ts:220-241`), so the two entry points disagree — a High, economically exploitable drift.
- **Fix:** Give `parseAcquisitionOptions` the resolved catalog machine's `capabilities`; for each option with `requiresCapability`, reject with `IMPLEMENT_INCOMPATIBLE` and the option id when the capability is missing, before any cash/ledger mutation. Share the check helper with `configure_machine` so there is one authority.
- **Positive regression:** `buy_machine equipmentId='lime_capable_spreader' options:['lime_spreader_kit']` charges 2400000+60000¢ and stamps 400 kg.
- **Negative regression:** `buy_machine equipmentId='utility_tractor_75' options:['lime_spreader_kit']` returns `IMPLEMENT_INCOMPATIBLE` with no ledger posting and no machine created.

## Medium

### LCS-005 — Seven-day purchase ordered too late is not rejected

- **Fix location:** `tools/registry/machinery.ts#buy_machine:426-429`. If `availableOrdinal > dayOrdinal(yearIndex,365)`, return `LEAD_TIME_EXCEEDS_HORIZON` with `enablingTool:'buy_machine'` and `data:{ used:true, availableDay }` before the ledger post. Mirror in `lease_machine:782-784`.
- **Finding:** a new spreader ordered on day 360 is accepted but cannot clear the lead inside the horizon; the prompt requires a specific rejection reason. Activation already gives `MACHINE_NOT_DELIVERED`, but the purchase itself is silent.
- **Positive regression:** day 60 purchase delivers on day 67 and binds to work.
- **Negative regression:** day 360 purchase is refused with `LEAD_TIME_EXCEEDS_HORIZON`; cash and fleet unchanged.

### LCS-006 — Factory option added after purchase is lost from resale/NAV basis

- **Fix location:** `tools/registry/machinery-configure.ts:337-359`: after posting `optionsAdjust.priceCents`, raise `fullConditionValueCents` by that amount and recompute `resaleValueCents` through `engine/machinery.ts#withRecomputedResale:286-298` for the configured machine.
- **Finding:** configure charges 60000¢ to `equipment`/`cash` but never updates the machine's value basis; `engine/machinery.ts#resaleValueAtCondition:266-278` and `scoring.ts:461-462` therefore price a kitted spreader as kit-less at disposal.
- **Positive regression:** a spreader bought for 2400000¢ then kitted for 60000¢ realises a higher sale quote than an otherwise identical kit-less spreader at the same condition/hours.
- **Negative regression:** a spreader with no kit has a bit-identical resale/NAV before and after the change.

### LCS-007 — Cold-exposure write bypasses the canonical resale basis

- **Fix location:** `engine/machinery-system.ts#applyMachineColdExposure:1108-1113`: replace the direct `resaleValueCents = fullConditionValueCents × condition / 100` write with `withRecomputedResale(machine, condition)` from `engine/machinery.ts:286-298`.
- **Finding:** the unhaircut write makes holding NAV (`scoring.ts:461-462`) exceed the realisable `machineSaleQuoteCents` by roughly 1/0.75 plus hours depreciation after a cold night.
- **Positive regression:** after a freezing night, stored `resaleValueCents` equals `realisticResaleValueCents(machine, condition)` and NAV matches the sale quote.
- **Negative regression:** a machine laid up for the year (or a non-freezing night) is bit-identical.

### LCS-008 — Lay-up does not block hitching and has no un-lay transition

- **Fix location:** add a `machine.laidUp === true && machine.layUpYearIndex === state.clock.yearIndex` guard to `engine/scheduler/machine-capability.ts#machineCapabilityVerdict:60-150` and `tools/registry-work-order-activation.ts:107-149` returning `MACHINE_LAID_UP` with `enablingTool:'unlay_machine'`; add a non-destructive `unlay_machine` tool in `tools/registry/machinery-logistics.ts` that clears `laidUp`, `layUpRequested` and `layUpYearIndex` and posts no refund.
- **Finding:** `laidUp` is read only by cold-exposure/lay-up/observe code; no activation check and no code sets `laidUp:false`. The stored state therefore cannot prevent hitching, and "un-lay-up retry" is not a real transition.
- **Positive regression:** a laid-up spreader is refused at `activate_work_order` with `MACHINE_LAID_UP`; after `unlay_machine` the same order activates.
- **Negative regression:** a machine never laid up is unchanged by the new tool (returns `NOT_LAID_UP`).

### LCS-009 — Lease flag never persisted; auction lease guard is dead

- **Fix location:** `tools/registry/machinery.ts#lease_machine:785-811`: add `leased: true` to the machine record; add a `machine.leased === true` guard to `#sell_machine:517-540` with `LEASED_MACHINE`.
- **Finding:** `tools/registry/machinery-auction.ts#list_machine_auction:44-50` checks `machine.leased`, but only the response data (`:821`) sets it. A leased spreader can be listed/sold as owned; no cash mint occurs because its basis is 0, but ownership is misrepresented.
- **Positive regression:** a leased spreader is refused by both `list_machine_auction` and `sell_machine` with `LEASED_MACHINE`.
- **Negative regression:** a purchased spreader lists and sells as before.

### LCS-010 — 500 km service interval has no standard-ruleset accumulator for implements

- **Fix location:** `engine/machinery.ts#machineServiceOverdue:405-408` and `engine/machinery-system.ts#applyMachineOdometer:973-988`: in `standard`, derive implement distance from progressed work (`order.totalDistanceKm` / `hours × SWITCH_TRAVEL_KMH`) and gate service on `MACHINE_SERVICE_DISTANCE_KM` (`:338`).
- **Finding:** the 500 km branch is explicitly "tracked by trucks"; `recordMachineDistanceKm` is `realism_v1`-only, so a wide spreader can never trip distance service in the default ruleset.
- **Positive regression:** accumulated 500 km of spreader work produces the service-due notice and `machineServiceOverdue` returns true.
- **Negative regression:** runs with no field distance remain bit-identical and keep the 100-hour interval.

### LCS-011 — Refuel invents a tank on a null-capacity implement

- **Fix location:** `tools/registry/machinery-logistics.ts#catalogFuelCapacity:505-528`: use `engine/machinery-system.ts#fuelCapacityFor:407-413` semantics — return `null` when catalog `fuel_capacity_l` is `null`, and reject `refuel` with `NO_ONBOARD_TANK` naming the tractor tool. Route spread-work diesel through the bound tractor's tank in `workOrderFuelBurnL`.
- **Finding:** the fallback `defaultFuelCapacityL('spreader') = 100` L lets a catalogue-implement enter the fuel/cold regime and burn the provisional 12 L/h (`machinery-system.ts:393`), while the canonical resolver returns `null`. Two authorities disagree on whether the spreader has a tank.
- **Positive regression:** `refuel` on `lime_capable_spreader` returns `NO_ONBOARD_TANK`; refuelling `utility_tractor_75` still fills 200 L and supports cold-start protection.
- **Negative regression:** machines with a positive catalog capacity have unchanged tank math.

### LCS-012 — Lime staleness cannot mature inside one 365-day season

- **Finding:** `engine/soil-grading.ts#LIME_STALE_DAYS_WITHIN_HORIZON:202-204` = 547.5 days (>365), so `limeStaleStatus:237-299` never returns stale in a single benchmark year and `limeStalenessYieldFactor:302-304` stays at 1. Historical `H-58-1` re-derived (threshold moved from 1095 to 547.5).
- **Fix location:** either lower the horizon-scoped threshold to ≤365 days and calibrate it explicitly, or keep the constant and add a `buildObservation` disclosure that staleness is beyond the horizon, excluding it from in-season scoring claims.
- **Positive regression:** a lime application early in a season is observable as stale by a later tick within the same horizon (or is explicitly disclosed as beyond-horizon).
- **Negative regression:** no-lime and fresh-lime fields keep quality factor 1 and bit-identical hashes.

### LCS-014 — `get_machinery_status` inverts the cold-start risk flag

- **Fix location:** `tools/registry/machinery.ts:279-281`: change `coldStartFailureRisk(machine.winterDiesel !== true, freezing)` to `coldStartFailureRisk(machine.winterDiesel === true, freezing)`, matching `engine/machinery-system.ts:184`.
- **Finding:** on a freezing day the status tool reports 0 risk for summer diesel and 0.25 for winter diesel — exactly backwards from the engine roll and `FUEL_GELLING_RISK` notice.
- **Positive regression:** a freezing-day spreader with summer diesel reads `coldStartRiskPct:0.25`; after `refuel grade:'winter'` it reads 0.
- **Negative regression:** a non-freezing day reads 0 for both grades.

### LCS-015 — Missing incorporation flag silently claims full pH credit

- **Finding:** `tools/registry-work-order-lime.ts:114-117,168-171` omits `incorporationPlanned` from `effectData` unless the caller passes a boolean; `engine/crop-operations.ts#applyLimeWorkOrder:363-369` applies the full rate only when the flag is `false`, and `:397-400` stamps `lime.status='incorporated'`. Surface-applied lime with no incorporation record therefore earns full credit by default.
- **Fix location:** in `createLimeWorkOrder`, default an omitted flag to `false` (surface/pending credit) or reject with `INCORPORATION_PLAN_REQUIRED`; only allow full credit when the agent explicitly records an incorporation pass.
- **Positive regression:** a lime order with `incorporationPlanned:true` earns full pH credit and `lime.status='incorporated'`.
- **Negative regression:** an order omitting the flag earns only the ~30% surface credit and `lime.status='applied_pending_incorporation'`.

## Low

### LCS-004 — Provider schema omits `options` on buy/lease while dispatch accepts it

- **Fix location:** `tools/input-schema-fallbacks.json#buy_machine / #lease_machine` key lists; regenerate via the schema migration script so `fallbackArgKeysFor` includes `options`, `optionIds`, `option_ids`; keep `tools/registry.ts#fallbackInputSchema:242-256` closed. Handler already reads them at `tools/registry/machinery.ts:141`.
- **Finding:** native tool-schema callers cannot express the 60000¢ kit on buy/lease (provider schema `additionalProperties:false`), though `ALL_TOOL_ARG_KEYS` lets dispatch accept them. Only `configure_machine` exposes the option keys — a localized schema-parity drift.
- **Positive regression:** exported `buy_machine` schema lists all three option aliases; a call carrying `options:['lime_spreader_kit']` passes validation.
- **Negative regression:** an unknown key such as `optionPriceCents` still fails closed with `VALIDATION_ERROR`.

### LCS-013 — No pre-consumption spread-width/rate/overlap disclosure for lime

- **Fix location:** `tools/registry-work-order-lime.ts#createLimeWorkOrder:50-69,160-172`: echo `tonsPerAcre`, field acres, `working_width_m` from catalog and the expected pH delta (from `engine/soil.ts#applyLime:676-679`) in the booking result and a notice that a mis-set rate is locked at completion; do **not** add a spreader to `CALIBRATION_KINDS` (`engine/calibration.ts:29-34`) — that would invent a bogus overdue interval.
- **Finding:** the only validation is `0 < rate ≤ 10 t/ac` and there is no width/overlap tolerance; a wrong rate surfaces only as a pH shortfall after the tons are consumed.
- **Positive regression:** booking a 2 t/ac pass discloses the rate and expected pH change before completion.
- **Negative regression:** a field with no lime order emits no new notice.
