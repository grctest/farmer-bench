# Stage 9 — Interaction with fields, herds, machines and staff

**Verdict: Fully functional (with a discovery caveat).** A delivered machine becomes a usable asset bound to work orders, no hidden labour gate blocks a correct purchase, and the machine effect path is real; the conflict flag is visible only through the advice/info surface, not at the buy tool.

## Gate assessment

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | Purchase and status tools are registered once; status reads all machine fields. |
| Reachable | Pass | No labour/certification/prerequisite gate on `buy_machine` or delivered-machine activation. |
| Executed | Pass (source-verified) | Delivered machines pass `machineDelivered`; work orders bind machine/operator via activation. |
| Effective | Pass | Machine weight affects planting compaction; repair downtime affects scheduler readiness. |
| Observable + recoverable | Partial caveat | Conflict-of-interest is discoverable via `get_advice`/`get_info_network`, not at the point of choosing `buy_machine` (ED-09). |
| Settled + durable | Pass | Machine persisted in `state.machinery.machines`, counted in NAV. |
| Repeatable + economical | Pass | New purchase adds a distinct machine; no field/herd biology mutated by dealer interactions. |

## Evidence matrix

| Element | Current reality | Source symbol (file:line) | Evidence class |
|---|---|---|---|
| Public tool / action + schema | `buy_machine`, `get_machinery_status`, `activate_work_order`, `configure_machine`, `calibrate_equipment` | `src/farmbench/tools/registry/machinery.ts:184, 309`; `src/farmbench/tools/registry-work-order-activation.ts`; `src/farmbench/tools/registry/machinery-configure.ts`; `src/farmbench/tools/registry/machinery-logistics.ts:41` | source-verified |
| Registration / availability | All once; phase `M/A/E` or `*`; work-order activation has state gating but is reachable once a machine and operator exist | `src/farmbench/tools/registry.ts:113-193, 380-441` | source-verified |
| Handler | `buy_machine` stamps machine; `maybeActivateWorkOrder` binds delivered machine and operator or queues with `enablingTool` | `machinery.ts:463-485`; `src/farmbench/tools/registry-work-order-activation.ts:120-140`; `src/farmbench/tools/registry-work-orders.ts` | source-verified |
| Engine mutation | Machine asset appended; `configure.implementWeightKg` read by `machinePhysicsForOrder`; no field/herd write | `src/farmbench/engine/equipment-acquisition.ts:29-43`; `src/farmbench/engine/machinery.ts:744-753`; `src/farmbench/engine/crop-completion.ts` | source-verified |
| Scheduler / Night caller | `capacityResourcesForState` and activation gate on `machineDelivered`; Night delivery notice | `src/farmbench/engine/scheduler/capacity.ts:66, 92`; `src/farmbench/engine/machinery-system.ts:843` | source-verified |
| Persisted state + invariants | `assertUnique(machineIds)`, `boundMachineIds(workOrders)` uniqueness; work orders must bind machine+operator when active | `src/farmbench/engine/state/invariants.ts:795-799, 842` | source-verified |
| Observation / alert | Status shows condition/hours/delivered/available; `crewHint`/`pendingInputs` patterns; no dealer-conflict alert | `machinery.ts:239-300`; `src/farmbench/engine/observe.ts`; `src/farmbench/engine/observe-alerts.ts:1499` | source-verified |
| Ledger / NAV settlement | Machine resale value in NAV `machinery` bucket; term-loan debt in liabilities | `src/farmbench/engine/scoring.ts:461-464, 501-505` | source-verified |
| Conflict visibility | `conflictOfInterest` published by `get_advice` and `get_info_network`; marketing `adviceSignal` defaults to `market_analyst` when no subscription | `src/farmbench/tools/registry/info-advice.ts:75, 268`; `src/farmbench/tools/registry/info-economy.ts:119-126`; `src/farmbench/engine/observe-views.ts:925-939` | source-verified |

## Full trace

`buy_machine` mutates only `machinery`, `finance`/`ledger`, `programsState` (covenant capex), and `finance.termLoans` when financed. It does not touch fields or herds. After the available ordinal, `machineDelivered(machine, yearIndex, day)` returns true (`machinery.ts:390-398`); `capacityResourcesForState` counts delivered serviceable machines (`scheduler/capacity.ts:66, 92`), and work-order activation refuses an undelivered machine with an `availableDay`/`availableYearIndex` annotation (`registry-work-order-activation.ts:131-138`) — an actionable activation path exists. No hidden labour gate blocks the purchase itself; owner labour appears only in the separate advice (`0.25 h`), calibration and repair paths.

The conflict flag is discoverable before acting only if the agent calls `get_advice` (source list) or `get_info_network`; the `buy_machine` description and `get_machinery_status` output do not carry it, and the observation's `marketing.adviceSignal` selects a subscribed source or defaults to `market_analyst` (`observe-views.ts:925-939`). **Finding ED-09.**
