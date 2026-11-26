# Stage 12 — Failure modes and recovery

**Gate result: Partially functional** (source-verified). Most guards are specific and non-destructive, but the missing weeder-attachment gate, free calibration branch and permanent lay-up break the failure/recovery contract for this entity.

## Evidence matrix

| Guard | Result code / behavior | Evidence | Class |
|---|---|---|---|
| Non-trafficable soil | Order paused with reason `field not trafficable`; `trafficOverride` permits forced work with priced mud/fuel wear | `scheduler/index.ts:549-565`; `#trafficOverrideFor` (361-367); `forcedWorkWeatherContext` (1180-1200); `work-orders.ts#WorkOrderEffectData` | SV |
| Missing/unqualified tractor or operator | `NO_OPERATOR`/`OPERATOR_EXHAUSTED`/`INSUFFICIENT_SKILL` in handlers; `operatorQualifiedForOperation` re-checked each tick; paused orders name enabling tools | `machinery-configure.ts:94-115`, `machinery-repair.ts:94-116`, `scheduler/index.ts:513-546`, `activation.ts:574-608` | SV |
| Dry tank / low reserve | `dry` flag pauses order with `machine refuel — tank dry`; `FUEL_RESERVE_LOW` notice names `refuel` | `machinery-system.ts:253-289, 923-952` | SV |
| Grounded machine | `MACHINE_OUT_OF_SERVICE` with reason `grounded_until_serviced` at activation and scheduler pause | `machine-capability.ts:81-92`; `scheduler/index.ts:567-585` | SV |
| Overdue service | `machineHoursUntilService` observable; `schedule_maintenance` can be filed; **no automatic due-service guard** | `machinery.ts#machineHoursUntilService`; `machinery-system.ts#runScheduledMaintenance`; MW-25-10 | SV |
| Cold start | `coldStartFailureRisk` adds 0.25 to breakdown odds; `FUEL_GELLING_RISK` notice; alert threshold wrong | `machinery.ts#coldStartFailureRisk`; `machinery-system.ts:181-185, 215, 867-917`; `observe-alerts.ts:922-929`; MW-25-05 | SV |
| Clean field / oversized weeds | Oversize refused at completion and activation with `WEED_TOO_LARGE_FOR_MECHANICAL`; clean field runs and is charged | `application-constraints.ts#weedToolDecision`; `crop-operations.ts:1063-1089`; `activation.ts:546-559`; MW-25-14 | SV |
| Rejected quote / sale | `PARTS_UNAVAILABLE`, `INSUFFICIENT_CASH`, `INSUFFICIENT_SKILL`, `SALE_REQUIRES_LIEN_RELEASE`, `MACHINE_IN_USE`, `LEASED_MACHINE`, `NEEDS_RELIST` — all return unchanged `state` before mutation | `machinery-repair.ts:41-199`; `machinery.ts:526-547`; `machinery-auction.ts:41-75, 131-173, 337-387` | SV |
| **Missing weeder-attachment guard** | `weed` orders bind on catalog-wide capability, so an agent can start a pass without owning/attaching the weeder; guard paths that should refuse an unmatched unit do not | `machine-capability.ts:107-140`; `crop-operations.ts:1055-1059` defaults tool to `weeder`; MW-25-02 | SV |
| **Free condition mint** | `calibrate_equipment` with no `kind` succeeds with no cost; guard path is an exploit, not a rejection | `machinery-logistics.ts:64-75`; MW-25-01 | SV |
| **Permanent lay-up** | `lay_up_machine` on an already laid-up machine returns `ALREADY_LAID_UP`; no un-lay tool exists, so the only "recovery" path loops to a tool that cannot help | `machinery-logistics.ts:734-743`; `observe-alerts.ts:934-936`; MW-25-03 | SV |

## Full trace

| Hop | Implementation |
|---|---|
| Public tool / action / schema | `start_work_order`, `activate_work_order`, `refuel`, `schedule_maintenance`, `calibrate_equipment`, `repair_machine`, `sell_machine`, `list/settle/relist_machine_auction`, `get_machinery_status`, `get_field_status`. All registered once; schemas in `input-schema-fallbacks.json` + `COMMON_TOOL_ARG_KEYS`. |
| Registration / availability predicate | `availableToolsForState` (`registry.ts:498-517`) filters by phase, `available`, `prerequisite`; machinery tools have no hidden state predicate. |
| Handler | Handlers listed above; each rejection returns the *input* `state` object, so no partial mutation escapes. |
| Engine mutation | Only after all guards pass: work-order status, machine condition/fuel, inventory, ledger, scheduled rows. |
| Scheduler / Night caller | `runScheduler` re-validates qualification, trafficability, machine availability and grounds each tick (`scheduler/index.ts:475-585`); paused orders carry `pausedReason`/`pausedDay` and resume via `autoResumeDecision` (`scheduler/carry-over.ts`) called by Night (`scheduler/index.ts:1340-1500`). |
| Persisted state / invariants | `assertStateInvariants` runs at every `runTick` (`engine/tick.ts:102-104`) and persisted reads; checks unique machine/order/notice ids, non-negative values, ledger/cash equality. |
| Observation / alert | `buildObservation` publishes paused orders and alerts with enabling tools (`observe.ts:179-189`); `observe-alerts.ts` covers cold start, lay-up, mud, breakdown recovery. |
| Ledger / NAV settlement | Rejections post nothing; successful actions post exactly one balanced entry set (subject to MW-25-04 for fuel). |
| Source symbols | `scheduler/index.ts#runScheduler`; `machine-capability.ts#machineCapabilityVerdict`; `machinery-system.ts#createMachinerySystem`; `observe-alerts.ts`; `state/invariants.ts#assertStateInvariants`; `machinery-logistics.ts#calibrateToolEntry`, `#layUpToolEntry`. |

## Gate assessment

- **Executed / Effective** — partial: guard codes are specific and mostly non-destructive, but three weeder-relevant guards are missing or wrong (MW-25-01, MW-25-02, MW-25-03).
- **Observable and recoverable** — partial (MW-25-05, MW-25-09).
- **Settled and durable** — source invariants hold; no adversarial runtime replay was performed.

**Evidence class: source-verified.**
