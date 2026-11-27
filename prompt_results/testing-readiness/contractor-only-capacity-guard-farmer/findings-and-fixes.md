# Findings and fixes — contractor-only capacity-guard farmer

Severity-ranked defects for the buyer-side, zero-machine lens. "Critical" = no full-season path exists or a domain rejection is turned into a harness fault; "High" = core economics/capacity/agent information wrong; "Medium" = real but localised wiring or attribution defect; "Low" = calibration, documentation or evidence gap. Proposed fixes are prose only — **no source, rule, golden, fixture or `lat.md/` file was modified**.

Every finding carries its `agent-readiness-v2` relevance. The v2 custom-hire audit is the sell-side mirror of this lens: `agent-readiness-v2/custom-hire-operator-farmer/` (index + F5/F6/F8/F10/F11/F17/N1) and `agent-readiness-v2/README.md#Cross-cutting state in v2`.

---

## Critical

### CG-1 — A zero-machine farm cannot plant or spray: capacity dead end
- **Evidence:** with `state.machinery.machines = []`, `plant_field` → `NO_CAPABLE_EQUIPMENT` (`no delivered, serviceable machine can perform this work`, `enablingTool: 'activate_work_order'`), `activate_work_order` → `UNKNOWN_ID`, and `hire_contractor({service:'plant'|'spraying'})` → `HARNESS_ERROR`. Contractor capacity for those services is available (`plant` 88.46%, `drill` 95%, `spraying` 100% remaining on seed 1). `hire_contractor till` works but posts `fuelCents: 0, wearHours: 0, machineId: null`.
- **Where:** `src/farmbench/tools/registry/machinery.ts:846-865`; `src/farmbench/tools/registry-work-order-activation.ts:85-97`; `src/farmbench/tools/registry-work-order-planting.ts` / `src/farmbench/tools/registry/field-work.ts` (`maybeActivateCropWorkOrder`); `src/farmbench/engine/equipment-acquisition.ts:7` (the deliberately unused workaround).
- **Proposed fix:** give contractor services a first-class execution path: when a `hire_contractor` booking is consumed, synthesise a work order whose `machineId`/`operatorId` are a registered contractor asset (or a null-machine execution mode in `runScheduler`) and feed the existing `applyCropWorkOrderCompletion` plant/spray handlers, including the seed identity and label gate from `lat.md/compliance-trade.md#Application label checks`. Do not require an owned machine for a service that is explicitly being bought. A minimal alternative is a documented `CONTRACTOR_UNSUPPORTED_SERVICE` rejection at booking time so the agent is not told capacity exists for a service that cannot execute.
- **v2 relevance:** the **F11** fix in `agent-readiness-v2/custom-hire-operator-farmer/findings-and-fixes.md` redirects plant/drill/spray to `plant_field`/`spray_field`, which this persona cannot use; `agent-readiness-v2/README.md` scenario 23 also records `NO_CAPABLE_EQUIPMENT` blocking work. Scope guardrail honoured: no machinery was bought.

### CG-2 — `ENABLING_TOOL_REQUIRED` is not a registered tool code, so a clean rejection becomes `HARNESS_ERROR`
- **Evidence:** `hire_contractor({service:'spraying'})` and `{service:'plant'}` return dispatcher `HARNESS_ERROR` with message "tool hire_contractor returned unregistered result code ENABLING_TOOL_REQUIRED". Grep finds the literal only at `src/farmbench/tools/registry/machinery.ts:856`; it is absent from `src/farmbench/tools/tool-codes.ts:23` `CANONICAL_TOOL_ERROR_CODES` and from `TOOL_RESULT_CODES`.
- **Where:** `src/farmbench/tools/registry/machinery.ts:846-865`; `src/farmbench/tools/tool-codes.ts:23`; `src/farmbench/tools/tool-codes.ts:473` (`requireToolResultCode`); `src/farmbench/runner/dispatcher.ts` code classification.
- **Proposed fix:** register `ENABLING_TOOL_REQUIRED` in `CANONICAL_TOOL_ERROR_CODES`/`TOOL_RESULT_CODES` and map it to `rejected` in `toolStatusForCode`, so the handler's existing `data.enablingTool` reaches the agent as a normal rejection. Add a dispatcher regression test that asserts `ok:false`, a non-harness code, and the enabling tool name for all three immediate services.
- **v2 relevance:** new regression introduced after `agent-readiness-v2/custom-hire-operator-farmer/findings-and-fixes.md#Medium F11` was addressed; the intent was right but the code is unwired.

---

## High

### CH-1 — Two cancellation constants settle different penalties; the documented one is dead
- **Evidence:** a 20-acre `combine_harvest` booking locks 14,720c and cancellation debits exactly **3,680c (25%)** through `contractorSpecPenaltyCents`, while `lat.md/machinery-labor.md#Contractor capacity` points at `cancellationPenaltyCents`, whose `CONTRACTOR_CANCELLATION_PCT = 0.15`. `bookContractor` even computes the 15% penalty into `ContractorBooking.cancellationPenaltyCents`, which the tool discards.
- **Where:** `src/farmbench/engine/contractor-capacity.ts:71` (`CONTRACTOR_CANCELLATION_PCT`), `:343` (`cancellationPenaltyCents`), `:296` (stored but unused); `src/farmbench/engine/task-assignments.ts:148` (`CONTRACTOR_SPEC_CANCELLATION_PCT = 0.25`), `:476` (`contractorSpecPenaltyCents`); `src/farmbench/tools/registry/machinery.ts:937-951, 1058-1060, 1298+`.
- **Proposed fix:** choose one published constant and use it everywhere: either have both tool paths call `cancellationPenaltyCents` and retire the 25% spec helper, or redefine the engine contract around 25% and update `CONTRACTOR_CANCELLATION_PCT`, the `cancellationPenaltyCents` doc comment, and `lat.md/machinery-labor.md#Contractor capacity`. Add a probe asserting the booked penalty and the cancelled penalty are equal.
- **v2 relevance:** `agent-readiness-v2/custom-hire-operator-farmer/findings-and-fixes.md#High F17` — reproduced verbatim with current numbers.

### CH-2 — `nextAvailableWeek` reports a week that is already full
- **Evidence:** after booking week 31, a second same-week booking returns `CONTRACTOR_UNAVAILABLE` with `nextAvailableWeek: 31`, and a third attempt also returns 31. The success branch applies state-derived context; the failure branch recomputes raw quotes and ignores the agent's booked days.
- **Where:** `src/farmbench/engine/contractor-capacity.ts:303-316` (`remainingByWeek` built from raw `contractorWeekQuote`, not `contractorAdjustedRemainingPct`); compare `:278-282` on the success branch.
- **Proposed fix:** pass the same `ContractorCapacityContext` (`bookedCrewDays`, `contractorScore`) into the candidate-week loop and use `contractorAdjustedRemainingPct` there, so the next-available week reflects the farm's own bookings and reputation. Add a regression that books a full week and asserts `nextAvailableWeek` is strictly greater than the booked week.
- **v2 relevance:** `agent-readiness-v2/custom-hire-operator-farmer/stage-3-booking.md` F6 partially fixed (pool is now stateful) but this residual inconsistency is new to this audit.

### CH-3 — Scheduler capacity is blind to contractor slots
- **Evidence:** zero-machine `get_action_capacity` reports `machines: 1` (base floor), `crew: 2`, `trucks: 1`, `schedulableCrew: 1`, with no contractor data; the same farm has 9 contractor service quotes available. `runScheduler` slots are computed only from owned machines/operators; `boundTruckSlots` is intact.
- **Where:** `src/farmbench/engine/scheduler/capacity.ts:49` (`capacityResourcesForState`), `:184` (`schedulableCrewSlots`); `src/farmbench/tools/registry/scheduler.ts:105` (`get_action_capacity`); `src/farmbench/engine/scheduler/index.ts:243, 324-330, 453-484`.
- **Proposed fix:** add an optional contractor-slot view to `Observation`/`get_action_capacity` sourced from `contractorAdjustedRemainingPct` per service/week and from outstanding `contractor_booking` crew-days, without changing `runScheduler` binding semantics (contractor work stays a direct completion path). Keep `trucks` bound to the owned fleet as documented.
- **v2 relevance:** `lat.md/scheduler.md#Crew capacity caveat` and `agent-readiness-v2/README.md` capacity fix are owned-fleet-only; `agent-readiness-v2/custom-hire-operator-farmer/stage-1-orientation.md` F5 observability gap remains half-open.

### CH-4 — Overlapping contractor windows are accepted
- **Evidence:** bookings `till` 220–227 and 222–229 on the same field both returned `OK`; `state.scheduled` stores only `dueDay` (start), so `endDay` is lost. The only guards are a booking-count cap and per-week crew-day capacity.
- **Where:** `src/farmbench/tools/registry/machinery.ts:919-935` (validates `endDay` range only), `:1021-1031` (scheduled item has no end day), `:953-962` (count cap).
- **Proposed fix:** persist `endDay` (or a window field) on the `contractor_booking` item and reject any new booking whose `[startDay, endDay]` overlaps an existing booking for the same field/service, with a `WINDOW_OVERLAP` code. Extend `bookedCrewDaysForWeek` to count crew-days across all overlapped weeks.
- **v2 relevance:** the v2 custom-hire booking stage asks for "non-overlapping windows" as an intended property; this audit shows it is unguarded even after the capacity fixes.

---

## Medium

### CM-1 — Real quote discovery still requires a mutation, and the market view is one week wide
- **Evidence:** `get_contractor_rate` (`src/farmbench/tools/registry/markets.ts:718`) quotes any caller-supplied `baseCents`/`remainingCapacityPct`; no `get_contractor_market` tool exists. `get_machinery_status` now returns 9 quotes but every quote carries `weekIndex: 0` while its `remainingCapacityPct` is drawn from an 8-week array, so the advertised multi-week look-ahead is not agent-addressable.
- **Proposed fix:** add a read-only `get_contractor_market` that returns one quote per `(service, week)` for the next eight weeks with correct `weekIndex`, and change `get_contractor_rate`'s description to "calculator"; keep the `get_machinery_status` block as a compact current-week view.
- **v2 relevance:** the exact fix requested by `agent-readiness-v2/custom-hire-operator-farmer/findings-and-fixes.md#High F5` is only partially implemented.

### CM-2 — Contractor work has no cost attribution on a zero-machine farm
- **Evidence:** with machines present, `till` posts `fuelCents: 4800`, `wearHours: 8` and mutates `utility_tractor_75` (hours 3200→3208, condition 65→64.6). With no machines, the same hire posts `fuelCents: 0`, `wearHours: 0`, `machineId: null` — the contractor's fuel and wear vanish, and `contractor_expense` is the only cost.
- **Where:** `src/farmbench/tools/registry/machinery.ts:1084+` (machine selection and `applyFieldOperationCompletion`); `lat.md/machinery-labor.md#Machinery wear` and `lat.md/scheduler.md#Scheduling loop` expect fuel/wear posting.
- **Proposed fix:** model contractor equipment as a virtual machine record (or compute fuel/wear from `machineFuelBurnL`/`applyMachineWear` with a catalog contractor profile) so every contractor job posts the same physical costs regardless of owned fleet; do not borrow an owned machine's condition for work the contractor performed.
- **v2 relevance:** `agent-readiness-v2/custom-hire-operator-farmer/findings-and-fixes.md#Medium F8` — fixed only for farms that own a machine; the persona in this audit owns none.

### CM-3 — No public path changes the `contractor` reputation score
- **Evidence:** `get_reputation` shows `contractor: 50/neutral`, and the score now demonstrably changes quotes (15→72.77%, 50→84.62%, 85→96.46% for till), but community tools move neighbour standing and `neighbour:*`/`regulator` reputation only; no tool writes `COUNTERPARTY.contractor`.
- **Where:** `src/farmbench/engine/reputation.ts:23,119`; `src/farmbench/tools/registry/community.ts:66,267,331,455`; `src/farmbench/engine/contractor-capacity.ts:82-90` (machinery `contractorContext`).
- **Proposed fix:** record contractor reputation on booking fulfilment, late cancellation and on-time completion via `adjustReputation(state, 'contractor', delta, reason, clock)`, and expose a read-only explanation in `get_reputation` (e.g. "on-time contractor jobs: N"). Tie standing gains from `share_equipment`/`donate` to the contractor score only where a service relationship exists.
- **v2 relevance:** closes the remaining half of `agent-readiness-v2/custom-hire-operator-farmer/stage-6-standing.md` F6/F14.

### CM-4 — Future bookings never become work orders
- **Evidence:** a `bookOnly` booking writes a `contractor_booking` payable in `state.scheduled` and nothing else; `contractor_booking` appears only in `machinery.ts` and `obligations-night.ts:47`. `observe.pendingInputs` (`src/farmbench/engine/observe.ts:606`) filters `input_delivery` only. Advancing the clock past `dueDay` did not (code-traced) create a work order.
- **Proposed fix:** add a Night/tick system that materialises due `contractor_booking` items into contractor work orders and routes them through `runScheduler`/`applyCropWorkOrderCompletion`, or clearly document them as payable-only reservations and surface them as `pendingInputs` with an explicit `booked` flag so the agent knows it must still call the immediate-hire path.
- **v2 relevance:** `agent-readiness-v2/custom-hire-operator-farmer/stage-3-booking.md` treats a future booking as a real locked window; for the buyer-side persona it is only a payable.

### CM-5 — No viable fixed-seed contractor-only season and no profitability floor
- **Evidence:** current seed-1 scripted run `profitCents: -5,634,594`, `profitable: false`; committed reference artifact says `-5,549,834` (a ~84,760c drift needing runtime confirmation under concurrent edits). No contractor-only driver exists in `lifecycle-drivers.ts`/`scenario-library.ts`.
- **Proposed fix:** add a deterministic `contractor_only_year` driver plus a reference artifact, resolve fixed-cost/yield calibration with external data, and only then add a profitability floor to `scripts/check-reference-year.ts` and the validity gates. Do not publish a profitability claim from a driver that owns machines and never hires contractors.
- **v2 relevance:** `agent-readiness-v2/README.md#Cross-cutting state in v2` calibration gap; `agent-readiness-v2/custom-hire-operator-farmer/findings-and-fixes.md#Medium F18`.

---

## Low

### CL-1 — Sell-side offer seam is still caller-fed
- **Evidence:** `post_custom_offer` (`src/farmbench/tools/registry/finance.ts:1661`) now writes `custom_offer:` keys into `programsState.applications`, but rate and units are supplied by the caller; `quote_custom_job`/`accept_custom_job` are absent. This does not affect the buyer-side persona directly but is the closest existing demand seam.
- **Proposed fix:** derive offers from neighbour/catalog demand and validate `record_ancillary_income` against a posted offer id; seed at least one offer in the canonical opening.
- **v2 relevance:** `agent-readiness-v2/custom-hire-operator-farmer/findings-and-fixes.md#Critical F2` is now only partially open — a writer exists, but demand is still absent.

---

## What held (regression-safe behavior)

- Seeded weekly pool, booked share, rate curve and `2.5×` ceiling (`contractor-capacity.ts:90,115,153`, `commercial-helpers.ts:8`) reproduce exactly; seed-1 `till` quote 2,589c, `combine_harvest` week-31 quote 736c/ac.
- Contractor market quotes are now visible without mutation through `get_machinery_status` (`machinery.ts:145`) — a real improvement over v2's invisible market.
- Bookings draw down a shared per-week pool: a second same-week `combine_harvest` booking was rejected `CONTRACTOR_UNAVAILABLE`; reputation shifts the same remaining% (72.77/84.62/96.46 across scores 15/50/85).
- Cancellation charges exactly once (3,680c on 14,720c), posts a balanced ledger entry, removes the scheduled item and restores capacity; booking ids are now unique after cancel+rebook.
- Owned-machine work orders bind/progress/complete and crop settlement works; contractor `combine_harvest` on a mature stand removes the stand, mints a graded corn lot and appends a completed `machineId:'CONTRACTOR'` work order through `applyCropWorkOrderCompletion` (the zero-yield lot in the probe was caused by under-seeding — "needs runtime confirmation" for a properly seeded stand).
- Truck-slot bounds (`boundTruckSlots`, `scheduler/index.ts:230`) and the one-slot overhead reserve (`capacity.ts:184`) still hold.
- No live provider was invoked; no files outside this deliverable folder were changed.
