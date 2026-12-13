# Findings and fixes - worker safety / PPE

Fixed setup: seed `42`, ruleset `realism_v1`, opening scenario "standard diversified farm", horizon 365 days. Runtime **not re-probed**; all findings are **source-verified** unless labeled.

**Counts: Critical 0, High 1, Medium 8, Low 7.**

IDs WS-01..02 are preserved from the prior run and re-verified; WSP IDs from the earlier remediation notes are referenced only as prior state.

---

## WS-03 (High) - `set_worker_schedule` cannot change shifts, time off or housing through the provider schema

- Evidence class: source-verified.
- Where: entry `src/farmbench/tools/registry/labor.ts:956-1056` (no hand-written `inputSchema`) -> `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (`787-848`), `#mutationToolArgKeys` (`347-368`), `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` (`1411-1430`).
- Why: the fallback schema keeps only argument words named in the description ("Set a worker schedule. Accepts an optional escalationContact ..."). `shiftHours`, `timeOffDays` and `housing` are not described, so they are filtered out of the provider-visible `inputSchema`; only `worker_id` and `escalation_contact` remain. The handler reads all of them, and the dispatch-only `validationInputSchema` still accepts them, so the published contract does not admit the tool's advertised capability.
- Fix: give `set_worker_schedule` a hand-written typed `inputSchema` in `labor.ts` (workerId/worker_id, shiftHours number in (0,12], timeOffDays integer 0-60, housing enum `provided|none`, escalationContact), mirroring `repair_machine`; alternatively add a `HANDLER_ARG_KEY_MAPS` entry and name the arguments in the description.
- Positive regression: `exportToolSchemas()` for `set_worker_schedule` declares `shiftHours`, `timeOffDays` and `housing`, and a call with `shiftHours: 10` changes `worker.shiftHours`.
- Negative regression: `shiftHours: 13` is still refused with `VALIDATION_ERROR` and the worker row is unchanged.

## WS-04 (Medium) - `get_safety_status` does not report worker injuries or claims

- Evidence class: source-verified.
- Where: `src/farmbench/tools/registry/observe.ts:1440-1496` (`hazards: safety?.incidents ?? 0`, notice filter `1484-1492`) versus the injury writers `src/farmbench/engine/labor-system.ts:843-877` (`WORKER_INJURY` notice, `labourManagement.injuries`, comp claim) and `src/farmbench/engine/observe-views.ts:4122` (injury on the worker view).
- Why: the persona's core outcome - a hand injured, out of the schedule for 2-4 days, with a comp claim - is not in the dedicated safety readout. `state.safety.incidents` is only bumped by infrastructure dust paths (`infrastructure-assets.ts:2478,3034`), and `WORKER_INJURY` is excluded from `recentNotices`. An agent orienting with the documented safety tools sees no injury state.
- Fix: in `get_safety_status` add `workers[id].injury`/`illness` (days remaining), the persisted `labourManagement.injuries` count and `compClaimsCents`, and include `WORKER_INJURY`/`WORKER_COMP_CLAIM` in `recentNotices`.
- Positive regression: after a Night injury the status shows the worker, kind and days remaining; a healthy crew reports no injury rows.
- Negative regression: a non-injury notice still does not appear in the safety notice list.

## WS-05 (Medium) - The two bin-entry handlers and the preview use different air temperatures

- Evidence class: source-verified.
- Where: `src/farmbench/tools/registry/operations.ts:652-662` (`bin_entry`, `air.airTemperatureC = tMaxC`) versus `src/farmbench/tools/registry/storage.ts:1030-1035` (`enter_bin`, `storageAirForDay({}, weather)` = mean of tMin/tMax) and `src/farmbench/tools/registry/infrastructure.ts:506-521` (`get_bin_safety_status`, mean); `src/farmbench/engine/storage-logistics.ts:286-316`.
- Why: the same lot on the same day previews one dust/fire risk in `get_bin_safety_status`, settles a different one through `manage_storage`, and a third through `bin_entry`; the entry also persists a different `grainTemperatureC` on the lot, which later feeds the Night heating pass and the sale-grade gate. On a hot day `tMaxC` is above the mean, so the entry risk is under-previewed.
- Fix: pick one authority (prefer `storageAirForDay` with the run weather) and have all three call it; pass the same `air` into `performBinEntry` from both handlers.
- Positive regression: the preview risk index equals the recorded `dustFireRiskIndex` for the same lot and day on both handlers.
- Negative regression: on a day with tMin = tMax all three remain equal (no behavior change).

## WS-06 (Medium) - `bin_entry`'s description promises a safety incident that the code deliberately does not record

- Evidence class: source-verified.
- Where: `src/farmbench/tools/registry/operations.ts:639-640` versus `src/farmbench/engine/bin-entry.ts:250-271`.
- Why: the description says "a denied entry records a safety incident", but the denial path only files a `BIN_ENTRY_DENIED` notice and explicitly avoids the 5,000c incident cost (`SAFETY_INCIDENT_COST_CENTS`, `safety.ts:156`). An agent reading the contract expects a priced incident and a hazard count that never change.
- Fix: correct the description to "a denied entry records a denial notice with reasons (no incident cost)", keeping the code as the safe outcome; or, if a charge is intended, call `recordSafetyIncident` - but the code comment argues against that.
- Positive regression: after a denied entry the description's claims match the payload (`BIN_ENTRY_DENIED`, no incident cost, `hazards` unchanged).
- Negative regression: an allowed high-risk entry still produces the dust/fire loss.

## WS-07 (Medium) - `manage_storage action=enter_bin` cannot name a lot through the provider schema

- Evidence class: source-verified.
- Where: `src/farmbench/tools/registry/storage.ts:2292-2298` description, `:2374-2376` handler; schema built by `mutationToolArgKeys` (`registry.ts:347-368`).
- Why: the `manage_storage` description never names a lot or structure, so `lot_id`/`lotId` (and `structureId`) are dropped from the provider schema; `performBinEntry` then sees an empty lot id and returns `UNKNOWN_LOT` (`bin-entry.ts:195-203`). The parallel `bin_entry` tool keeps `lot_id` because its description names the lot, so the two public entry paths are not at parity.
- Fix: describe the `enter_bin` arguments in the `manage_storage` description or give the entry a hand-written schema/HANDLER_ARG_KEY_MAPS entry naming `lotId`/`lot_id` and `structureId`.
- Positive regression: `manage_storage action=enter_bin lot_id=<existing>` reaches the gate and records an entry.
- Negative regression: an unknown lot id is still refused with `UNKNOWN_LOT` and no record.

## WS-08 (Medium) - The persisted oxygen-probe seam has no writer

- Evidence class: source-verified.
- Where: `src/farmbench/engine/bin-entry.ts:24-38,63-75` (`BinEntrySafetyState.oxygenPct`, default `BIN_ENTRY_SAFE_OXYGEN_PCT = 21`); the only `binEntrySafety` writer is `storage.ts:1096-1099` (`standbyObserverId`).
- Why: `resolveBinEntrySafety` prefers a persisted probe reading, but no tool or Night pass ever writes `oxygenPct` (or `harnessLotId`). The oxygen gate is therefore always 21 and never reflects a real atmosphere; the documented "probe-measured oxygen is authoritative" seam is a declared field without a live producer.
- Fix: add a metered probe action (e.g. `manage_storage action=probe_bin_oxygen` or an infrastructure inspection tool) that writes a bounded reading with cost/sensor state, or delete the seam and document the constant.
- Positive regression: after a probe the resolved source is `persisted_probe` with the recorded value.
- Negative regression: with no probe the source stays `engine_safe_air_default` and the gate uses 21.

## WS-09 (Medium) - The spray PPE gate accepts one respirator for the whole crew

- Evidence class: source-verified.
- Where: `src/farmbench/engine/labour-compliance.ts#sprayPPEStocked` (`213-220`), gate `src/farmbench/tools/registry-work-order-activation.ts:513-529`.
- Why: the gate requires `usablePPEQuantity(...) >= 1`, while `usablePPEQuantity` caps at employed headcount and `ppeHazardFactor` scales by coverage. One applicator respirator clears spray for a six-hand crew even though only one sixth is protected; the lat.md text says the stock "covers the working crew".
- Fix: require allocated units >= the number of hands that can bind (employed hands plus the owner), using `usablePPEQuantity`, and report the shortfall in the refusal data.
- Positive regression: one respirator with three employed hands refuses spray with `PPE_REQUIRED` and `requiredUnits: 4`; four respirators pass.
- Negative regression: on an owner-only farm one respirator still passes.

## WS-10 (Medium) - Strain exposure is projected from shift length, not hours worked

- Evidence class: source-verified.
- Where: `src/farmbench/engine/safety-system.ts#workerStrainExposure` (`42-67`, `worker.shiftHours` at `61`) versus the Night roll's actual hours (`src/farmbench/engine/labor-system.ts:825-854`, `approxDayHours` from `cycle.cappedHours` or accrued pay).
- Why: the status projects the 6 h ergonomic threshold from the configured shift, so rotating a hand onto a short day (the persona's main mitigation) does not change the reported strain rate; only changing the shift setting does. The preview and the roll use different inputs.
- Fix: pass hours actually worked today (e.g. `operatorHoursWorkedOnDay(state, workerId, absoluteRunDay(...))` plus chore hours) into `workerStrainExposure`, keeping `shiftHours` as a separate bound field.
- Positive regression: after a 4 h day the strain rate is 0 (below threshold) even with a 12 h shift; after a 10 h day it is positive.
- Negative regression: a worker with no work today reports 0 strain but still reports its shift bound.

## WS-15 (Medium) - Two Night authorities price the unfiled filing obligation differently, and filing can double-charge

- Evidence class: source-verified.
- Where: `src/farmbench/engine/labour-compliance.ts#advanceLabourComplianceNight` (`411-461`, full `compliancePenaltyCents`) versus `src/farmbench/engine/finance/payroll-night.ts:34-90` (`labourFollowUpPenaltyCents` only), sharing the marker `labour_filing_unfiled:<year>:<id>`; filing reads only `obligations` for prior charges (`labour-compliance.ts:302-313`).
- Why: labour runs before finance (`CANONICAL_SYSTEM_ORDER`, `src/farmbench/engine/tick.ts:33-50`). With a labour-compliance seam present, labour charges the full compounding penalty and sets the marker, so finance is dead. With no seam, labour returns early (`375-377`) and finance charges only 2-4 days of penalty. Additionally the finance charge writes no obligation record, so a later `fileLabourFiling` sees `priorChargedCents = 0` and charges the full late penalty again.
- Fix: keep one authority (delete the unfiled loop from `payrollPenaltyNight` or from `advanceLabourComplianceNight`), and have whichever charges write a `LabourObligationRecord` so filing settles the remainder exactly once. Also cap `prior + remaining + followUp` at `penaltyCapCents`.
- Positive regression: after a Night charge, filing costs `fullPenalty - charged` and the year's total equals `min(cap, ...)`.
- Negative regression: filing before the due day charges nothing and posts no obligation.

## WS-01 (Low, prior) - `get_safety_status` hardcodes `buy_ppe` as the enabling tool

- Evidence class: source-verified.
- Where: `src/farmbench/tools/registry/observe.ts:1475`.
- Why: when the dominant hazard is a missing certification, heat or strain, the agent is pointed at PPE regardless.
- Fix: derive the tool from the dominant hazard and return a precedence-ordered `enablingTools` list (missing cert -> `train_worker`/`manage_workforce`; high heat/strain -> `set_worker_schedule`/`rest_worker`; high PPE factor -> `buy_ppe`).
- Positive regression: a hot day with full PPE and no certs returns the certification/heat tool.
- Negative regression: empty PPE with low heat still returns `buy_ppe`.

## WS-02 (Low, prior) - PPE stock never depletes, expires or is consumed

- Evidence class: source-verified.
- Where: `src/farmbench/engine/labour-compliance.ts#buyPPE` (`486-560`), `#ppeHazardFactor` (`184-204`).
- Why: stock is a permanent merged count; after one purchase the hazard factor is permanently reduced, so the PPE strategy has a one-time cost and no ongoing decision.
- Fix: add a seasonal expiry or per-incident consumption of the relevant line in the Night pass and surface remaining life in `ppeStatus`.
- Positive regression: an incident consumes a unit and the factor rises until restocked.
- Negative regression: a quiet year with no expiry rule leaves stock and factor unchanged.

## WS-11 (Low) - `buy_ppe` cannot set a quantity through the provider schema

- Evidence class: source-verified.
- Where: `src/farmbench/tools/registry/compliance.ts:955-980`; `quantity` is filtered out by `mutationToolArgKeys` because the description never names it.
- Fix: name `quantity` in the description or add a typed schema.
- Positive regression: `buy_ppe ppe_id=respirator quantity=3` creates a line of 3 in one call.
- Negative regression: quantity 0 is refused with `VALIDATION_ERROR`.

## WS-12 (Low) - `manage_workforce action=roster` loses its task, assignees and interval arguments

- Evidence class: source-verified.
- Where: `src/farmbench/tools/registry/workforce.ts:92-128`; the description (`41-42`) never names `task`, `chore`, `assignees`, `intervalDays` or `herdId`, so those keys are dropped from the provider schema.
- Why: `roster` then calls `isCareTask('')` and returns `VALIDATION_ERROR` for a schema-conforming caller.
- Fix: describe the roster arguments or add a `HANDLER_ARG_KEY_MAPS` entry.
- Positive regression: `roster task=dairy assignees=['W-1'] intervalDays=2` books the duty.
- Negative regression: an unknown care task is still refused.

## WS-13 (Low) - `train_worker`'s description says a certification is not granted, but it runs the exam

- Evidence class: source-verified.
- Where: `src/farmbench/tools/registry/labor-training.ts:30-31` versus the handler (`64-114`) that calls `attemptCertification` and can grant the cert.
- Fix: correct the description (or reject `certification` and route it to `manage_workforce`).
- Positive regression: the description matches the observed result for both a pass and a fail.
- Negative regression: plain training still costs 125 and grants 0.1 skill.

## WS-14 (Low) - Consumable PPE is posted to the capital `equipment` account

- Evidence class: source-verified.
- Where: `src/farmbench/engine/labour-compliance.ts:530-538`.
- Why: PPE is a consumable stock, not a machine; the `equipment` account is the machinery capital balance read by disposal-gain paths (`machinery.ts#machineBookValueCents`, `1996-2011`), so safety purchases inflate a capital account that nothing consumes.
- Fix: post to an expense/consumables account (or an inventory account if PPE stock is meant to be an asset).
- Positive regression: a PPE purchase leaves the `equipment` balance unchanged and posts to the chosen account.
- Negative regression: machinery book value and disposal gains are unchanged before and after the purchase.

## WS-16 (Low) - An injury notice points at `hire_worker` as its enabling tool

- Evidence class: source-verified.
- Where: `src/farmbench/engine/observe-alerts.ts:3903` (`WORKER_INJURY: 'hire_worker'`).
- Why: the recovery path for an injured hand is rest/reassignment (`rest_worker`, `set_worker_schedule`, `delegate_work_order`), not hiring.
- Fix: map `WORKER_INJURY` to `rest_worker`.
- Positive regression: an injury notice resolves `enablingTool: 'rest_worker'`.
- Negative regression: the notice still names the injured worker id.
