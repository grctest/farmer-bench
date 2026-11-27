# Findings and fixes — wear-breakdown capacity farmer

Severity: HIGH = capacity rebinding contract broken on live path; MEDIUM = agent-visible gap; LOW = doc/design note.

## HIGH-1 — Phantom one-machine slot blocks full capacity rebinding

`src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState:232` returns `machines: Math.max(base.machines, serviceable.length)` while `DEFAULT_CAPACITY_RESOURCES.machines = 1` (66–70). `lat.md/scheduler.md#Capacity` says the default is "a floor/fallback, never a phantom slot" and `lat.md/machinery-labor.md#Machinery wear` promises grounding rebinds slots. Runtime probe (seed 1): grounding all 10 machines (`condition:39, outOfService:true, readyTick:1000`) yielded `get_action_capacity` `{machines:1, trucks:0}` — trucks rebind to zero, machines do not.

**Fix**: use `serviceable.length` as the machine count whenever `state.machinery.machines.length > 0`; retain `base.machines` only when the fleet is empty (legacy/no-fleet fallback). Mirror the same rule in `observe-views.ts#capacity` and `tools/registry/scheduler.ts#get_action_capacity` (both already call the helper, so one change propagates).

## MEDIUM-1 — `MACHINE_GROUNDED` notice has no enabling tool

`machinery-system.ts:499-510` emits `MACHINE_GROUNDED` with text "Use repair_machine or schedule_maintenance before resuming", but `src/farmbench/engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE:2208-2310` maps `MACHINE_BREAKDOWN → repair_machine` and omits `MACHINE_GROUNDED`. `noticeEnablingTool` (2310–2316) therefore returns undefined, so the observation's notice slice carries no actionable tool. Runtime probe (seed 1, synthetic notice burst) confirmed `MACHINE_GROUNDED` notices were not counted as actionable.

**Fix**: add `MACHINE_GROUNDED: 'repair_machine'` to `NOTICE_TOOL_BY_CODE` and add a unit test asserting the observed notice has `enablingTool`.

## MEDIUM-2 — Standard-season lay-up is only explicit

`machinery-system.ts#applyMachineLayUp:1541-1552` auto-lays-up only under `realism_v1`; under `standard` it requires `layUpRequested` set by `lay_up_machine`. No automatic cost/notice occurs in a freezing standard season otherwise.

**Fix**: either add a standard freezing-season branch (with explicit cost posting) or document the requirement in `lat.md/machinery-labor.md#Acquisition and auctions`. Use `validateAlways`/reference-year regeneration if changing standard-run physics.

## LOW-1 — Breakdown posts no immediate finance

`rollBreakdown` branch (`machinery-system.ts:394-407`) writes `outOfService`, `readyTick`, `partsStatus` and notices but no ledger entry; the repair cost is charged only when the agent repairs. Wear/fuel costs do post via `scheduler/index.ts#postWorkOrderCosts`.

**Fix**: add a bounded diagnostic debit in the breakdown branch if immediate cost recognition is desired; otherwise clarify docs.

## Non-findings (verified working)

- `applyMachineWear` and `rollBreakdown` have live callers in the machinery tick and tool paths — source-verified.
- `machineGrounded` is consumed by capacity and scheduler gates — source-verified.
- `repairQuoteCents`, `repairPartsDelayDays`, `repairDowntimeDays` and the repair tool charge + withhold the slot — source-verified.
- `get_machinery_status` surfaces grounded/outOfService/condition/hours/fuel — runtime-probed.
