# Stage 6 — Wear, service and breakdown

**Verdict: Partially functional.** Structures do age via a flat monthly decrement and machine wear/breakdown/grounding helpers are live in the scheduler and machinery night pass. A laid-up machine is not exempt from wear or breakdown, no structure failure changes any service it provides, and a failed barn/shed has no specific observable code beyond a generic notice.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `repair_machine`, `repair_structure`, `lay_up_machine`, `get_structure_status` registered once. |
| Reachable | Pass | Service actions callable in M/A/E; cost/time gates checked at handler. |
| Executed | Pass | Machinery night pass and scheduler run every tick. |
| Effective | Partial | Machine condition/availability change; structure failure does not change housing/cover services. |
| Observable + recoverable | Partial | `MACHINE_BREAKDOWN` → `repair_machine` enabling tool exists; failed structure has no dedicated code. |
| Settled + durable | Pass | Condition/resale persist; repairs post once. |
| Repeatable + economical | Partial | Wear repeats, but shed shelter does not moderate it. |

## Evidence matrix

| Claim | Class | Source symbol (file:line) | Result |
|---|---|---|---|
| Condition decays from use and weather | source-verified | `engine/machinery.ts#applyMachineWear:175-198`; `engine/finance/household-night.ts#structuresWearNight:13-29` | Confirmed for machines; structures use a flat 0.5 per 30 days regardless of use/weather (BMS-13) |
| `applyMachineWear` applies to machinery in use while stored machine governed by shelter | source-verified | `engine/machinery.ts:175-198`; `engine/machinery-system.ts#applyMachineColdExposure:1064-1114` | Partial — wear is applied via work orders without checking `laidUp`; only cold soak is suppressed (BMS-05) |
| Structure reaching failure changes services it provides | source-verified | `engine/infrastructure-assets.ts#applyStructureWeatherDamage:381-402`; `tools/registry/housing.ts:265-271` | **Fail** — damage never sets an infrastructure `failed` flag for the opening barn |
| `breakdownHazard`/`machineGrounded` operate for equipment drawn out of a failed shed | source-verified | `engine/machinery.ts#breakdownHazard:201`, `#machineGrounded:401`; `engine/scheduler/capacity.ts:64-65,90-91` | Confirmed as generic helpers; not shed-dependent |
| Service actions reachable with cost and time | source-verified | `tools/registry/machinery-repair.ts#repair_machine:29-295`; `repairDowntimeDays`/`readyTickAfterDays` :170-176, :220 | Confirmed |
| Failed structure observable with specific code | source-verified | `engine/infrastructure-assets.ts#advanceInfrastructureNight:707-723` emits `INFRASTRUCTURE_FAILED`; `engine/events.ts:521-528` emits `EVENT_*` | Partial — `INFRASTRUCTURE_FAILED` is for infrastructure assets, not `state.structures`; storm damage notice is passive (BMS-10) |

## Full trace

- **Public tool/action + exact schema.** `repair_machine` (`tools/registry/machinery-repair.ts:33`, generated schema includes `machineId`, `conditionGain`, `vendor`, `workerId`, `express`); `repair_structure` (`:300`); `lay_up_machine` (`tools/registry/machinery-logistics.ts:708`); `get_machine_status` and `get_structure_status` (phase `*`).
- **Registration/availability predicate.** `repairToolEntries` spread `tools/registry/machinery.ts:635`; no availability predicates on repair tools; `dry_run` accepted for `machinery` domain (`tools/registry.ts:198-209`).
- **Handler.** `repair_machine` handler `tools/registry/machinery-repair.ts:39-294` (skill/parts/cash gates, yard vs dealer); `repair_structure` `:306-393`.
- **Engine mutation.** `applyMachineWear` (`engine/machinery.ts:175`) calls `withRecomputedResale` (`:286`) so condition/resale stay coupled for machines; `structuresWearNight` (`engine/finance/household-night.ts:13`) decrements only `condition`; `rollBreakdown` (`engine/machinery.ts:224`) used by scheduler; `repairMachine` (`:244`).
- **Scheduler/Night caller.** `engine/machinery-system.ts#createMachinerySystem` runs the per-tick fleet pass; scheduler posts wear/fuel (`engine/scheduler/index.ts`); `structuresWearNight` runs in Night finance (`engine/finance-system.ts:114`).
- **Persisted state + invariants.** `MachineState.condition/fullConditionValueCents/engineHours/outOfService/readyTick`; `StructureState.condition`; invariants check condition bounds (`engine/state/invariants-extra.ts:664`) and ledger balance (`engine/state/invariants.ts:89`). Nothing requires a failed structure to stop providing housing/cover.
- **Observation/alert.** `MACHINE_BREAKDOWN` alert names `repair_machine` (`engine/observe-alerts.ts:1499`); `get_structure_status` reports condition and `enablingTool:'repair_structure'`; `get_machine_status` reports grounding via `machineGrounded`.
- **Ledger/NAV settlement.** Machine repair posts `repairs`/`cash` (+parts/inventory credit) once (`tools/registry/machinery-repair.ts:236-262`); structure repair posts once (`:370-387`); both derive NAV from condition-adjusted basis.
- **Exact source symbols.** `engine/machinery.ts#applyMachineWear:175`, `#breakdownHazard:201`, `#rollBreakdown:224`, `#machineGrounded:401`, `#withRecomputedResale:286`, `engine/machinery-system.ts#applyMachineColdExposure:1064`, `engine/finance/household-night.ts#structuresWearNight:13`, `engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE:1495`.
- **Evidence class.** source-verified; no runtime probe.

## Findings

- **BMS-05 (High)** — laid-up machines still wear/break and remain schedulable.
- **BMS-13 (Low)** — structure wear does not recompute resale/basis and wears identically when storm-broken.
- **BMS-10 (Medium)** — no specific structured failure code/enabling tool for a storm-broken structure.
