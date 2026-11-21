# Dead end check

**Verdict: UNGUARDED — a critical dead end exists.** A zero-machine farm cannot plant or spray by any public path; no machinery was purchased to work around it (scope guardrail).

## Question

Prompt section 3(6): "is any operation impossible without an owned machine even when contractor capacity exists?"

## Source trace

- `src/farmbench/tools/registry-work-order-activation.ts:85-97` requires a real owned `machineId` to activate a work order; missing/unknown machine yields `UNKNOWN_ID`.
- `src/farmbench/tools/registry-work-order-planting.ts` / `src/farmbench/tools/registry/field-work.ts` route planting through `maybeActivateCropWorkOrder`; with no delivered serviceable machine the tool returns `NO_CAPABLE_EQUIPMENT`.
- `src/farmbench/tools/registry/machinery.ts:846-865` rejects immediate contractor `spraying`, `plant`, `drill` with `ENABLING_TOOL_REQUIRED`, directing the agent to `spray_field` / `plant_field` — which themselves require an owned machine. The code is not in `src/farmbench/tools/tool-codes.ts:23` `CANONICAL_TOOL_ERROR_CODES`, so `requireToolResultCode`/`classifyToolError` turns it into a harness fault.
- Contractor capacity itself is available for these services: `get_machinery_status` exposed `plant` 88.46%, `drill` 95%, `spraying` 100% remaining on seed 1, and `bookContractor` will accept bookings for them.
- `src/farmbench/engine/equipment-acquisition.ts:7` `buyMachine`, `:26` `sellMachine`, `:46` `leaseMachineCostCents` are the only ownership-changing paths; deliberately **not** used in this audit.

## Observed (seed 1, state with `machinery.machines = []`)

| Probe | Result |
|---|---|
| `get_machinery_status` | `machines: []`, but contractor quotes present for all 9 services. |
| `get_action_capacity` | `machines: 1` (base floor), `crew: 2`, `trucks: 1`, `schedulableCrew: 1` — no contractor view. |
| `start_work_order({operation:'till'})` | `OK`, `status: 'proposed'`, `machineId: null`. |
| `activate_work_order({machineId:'M-1'})` | `UNKNOWN_ID` — no machine exists. |
| `plant_field({fieldId:'F-001', crop:'corn', seedUnits:10})` | `NO_CAPABLE_EQUIPMENT`, reason "no delivered, serviceable machine can perform this work", `enablingTool: 'activate_work_order'`, work order left `proposed`. |
| `hire_contractor({service:'plant'})` | `HARNESS_ERROR`: unregistered `ENABLING_TOOL_REQUIRED`. |
| `hire_contractor({service:'spraying'})` | Same `HARNESS_ERROR`. |
| `hire_contractor({service:'till'})` | `OK`, effect `tilled`, but `fuelCents: 0`, `wearHours: 0`, `machineId: null`. |
| `hire_contractor({service:'combine_harvest'})` with a mature stand | Can settle (see work-order-completion.md), but on a zero-machine farm there is no seeded stand to harvest unless the farm could plant — which it cannot. |

**Conclusion:** a contractor-only farmer can till (with no field-effect cost attribution) and can, in principle, harvest a stand it did not plant, but it cannot establish a crop. A full planting→spraying→harvesting season via contractors alone is impossible. The "capacity dead end" is therefore real and is recorded as a finding rather than worked around with `buyMachine`.

## Relevance to agent-readiness-v2

`agent-readiness-v2/README.md` scenario 23 (`forage-hay-enterprise-farmer`) records `NO_CAPABLE_EQUIPMENT` blocking orders; scenario 11 (`land-expansion-leasing-farmer`) and `agent-readiness-v2/solo-diy-farmer/stage-3-work-orders-and-labor.md` cover owned-machine/solo capacity. The custom-hire audit's **F11** fix (`agent-readiness-v2/custom-hire-operator-farmer/findings-and-fixes.md#Medium`) is the direct source of this dead end's harness error: it redirects to an enabling tool that the zero-machine persona cannot use. `lat.md/scheduler.md#Crew capacity caveat` claims "crop-work tools bind a runnable machine/operator or queue the work rather than charging seed for a `proposed` order" — true, but queueing does not create a machine, so the work never runs for this persona.

## Assessment

**UNGUARDED.** This is the central failure of the capacity-guard lens: contractor capacity exists and is visible, yet the enabling tools for planting and spraying are machine-gated, and the contractor fallback for those services is a dispatcher harness fault.
