# Stage 12 — Failure modes and recovery

**Stage verdict:** Partially functional (`LCS-001`, `LCS-002`, `LCS-003`, `LCS-005`, `LCS-008`, `LCS-011`, `LCS-015`). All evidence `source-verified`; runtime `not re-probed`.

## Evidence matrix

| Guard | Source symbol / location | Evidence class | Result |
|---|---|---|---|
| Seven-day lead not cleared | `tools/registry-work-order-activation.ts:129-141` → `MACHINE_NOT_DELIVERED` with `availableDay`/`availableYearIndex`; `machine-capability.ts:81-98` for auto-dispatch; buy-time rejection missing (`LCS-005`) | `source-verified` | Specific, non-destructive at activation; accepted at buy time (gap) |
| No kit where 400 kg required | no hopper requirement exists; `MACHINE_FACTORY_OPTIONS` kit is optional and the lime gate checks only `kind === 'spreader'` (`registry-work-order-lime.ts:121-159`); `machineCapabilityVerdict` ignores `fertilize` (`LCS-001`, `LCS-002`, `LCS-003`) | `source-verified` | **Fail** — kit-less/non-spreader path allowed |
| No lime inventory | `createLimeWorkOrder:88-98` → `INSUFFICIENT_INVENTORY` with requested/available; completion throws if overdrawn (`crop-operations.ts:355-359`) | `source-verified` | Pass — specific and non-destructive |
| Mud / frost / forced | `scheduler/index.ts:552-558` pauses with `field not trafficable`; `trafficOverride` opts in with priced wear/fuel (`:361-365,1563-1578`) | `source-verified` | Pass |
| Unqualified operator | `registry-work-order-activation.ts:150-189` → `NO_OPERATOR` / `OPERATOR_EXHAUSTED`; qualification `scheduler/index.ts#operatorQualifiedForOperation` | `source-verified` | Pass |
| Dry tank | `machinery-system.ts:253-257,276-288` → `pausedReason 'machine refuel — tank dry'`, `FUEL_RESERVE_LOW` notice, `refuel` recovery (but synthetic for implements — `LCS-011`) | `source-verified` | Pass for in-regime machines |
| Grounded machine | `machineGrounded` gate `machine-capability.ts:76-85` and `registry-work-order-activation.ts:116-128` → `MACHINE_OUT_OF_SERVICE reason grounded_until_serviced` | `source-verified` | Pass |
| Overdue service | `machineHoursUntilService`/neglect uplift raises breakdown (`machinery.ts:416-426`); `MAINTENANCE_DEFERRED` when cash short (`machinery-system.ts:1165-1188`) | `source-verified` | Pass for hours; 500 km unimplemented (`LCS-010`) |
| Cold start | `coldStartFailureRisk` adds ≤0.25 risk (`machinery-system.ts:182-185,215`), `FUEL_GELLING_RISK` notice; inverted status readout (`LCS-014`); no un-lay (`LCS-008`) | `source-verified` | Partial |
| Rejected quote | `machinery-repair.ts` returns unchanged state on every rejection (`:45-71,72-79,99-114,123-156,197-199`) | `source-verified` | Pass |
| Sale / lien | `lienSaleGuard` → `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool:'release_lien'` (`machinery.ts:526-540`, `machinery-auction.ts:158-173`); leased guard dead (`LCS-009`) | `source-verified` | Partial |
| No cash mint / duplicate asset / half-applied lime | buy posts once with `cashAlreadyPosted`; duplicate machine id refused; lime overdraft throws before state commit; zoned lime still routes to `applyFieldOperationCompletion` (`fertilize` absent from `ZONE_COMMITTABLE_OPS`, `zone-commit.ts:24-32`) so inventory is consumed once | `source-verified` | Pass in the standard path |

## Full end-to-end trace

- **Public tool / action + exact schema:** failing tools are `buy_machine`, `configure_machine`, `apply_lime`, `activate_work_order`, `refuel`, `lay_up_machine`, `repair_machine`, `sell_machine`, `list_machine_auction`; all generated closed schemas except `lay_up_machine` (hand-written). Rejection codes are specific: `MACHINE_NOT_DELIVERED`, `INSUFFICIENT_INVENTORY`, `IMPLEMENT_INCOMPATIBLE`, `NO_OPERATOR`, `OPERATOR_EXHAUSTED`, `MACHINE_OUT_OF_SERVICE`, `TANK_FULL`, `TANK_CAPACITY`, `INSUFFICIENT_FUNDS`, `SALE_REQUIRES_LIEN_RELEASE`.
- **Registration / availability predicate:** `TOOL_REGISTRY` uniqueness (`registry.ts:432-441`), provider visibility (`:519-522`), phase/state filters (`:498-517`); enabling-tool integrity `engine/enabling-tool-integrity.ts#validateRegisteredToolReference` validates advertised enabling tools against provider-visible names.
- **Handler / rollback:** `invokeToolCore` (`runner/dispatcher.ts:881-`) validates (`tool-validation.ts:39-71`), normalizes aliases (`:1387`), charges rounds, records transcript; `invokeBatch` snapshots and restores mutable state (`runner/session-snapshot.ts`); rejection branches return the original `state` object.
- **Engine mutation on recovery:** `activateWorkOrder` binds qualified machine/operator; `refuel` swaps winter grade or schedules delivery; `repair_machine` sets `readyTick`, `completeReadyRepairs` clears `outOfService`; `runScheduledMaintenance` restores condition; `configure_machine` rebinds attachments.
- **Scheduler / Night caller:** `runScheduler` pauses/resumes (`scheduler/carry-over.ts#autoResumeDecision`), `createMachinerySystem` Night passes repair completion/lay-up/cold exposure/delivery; `assertStateInvariants` runs every tick (`tick.ts#runTick`) and on snapshot read.
- **Persisted state + invariants:** `workOrders[].status`/`pausedReason`, `machine.outOfService`/`readyTick`, `state.inventory`, `state.scheduled`, ledger; invariants `state/invariants.ts:475-535,795,842,896-975`.
- **Observation / alert:** `observe-alerts.ts#noticeEnablingTool` maps notices to real tools; `buildObservation` surfaces paused order with `activate_work_order`, machine-breakdown pause with `repair_machine` + `activate_work_order`; `lockedUntilPhase` for 3-strike locks (`tools.md`).
- **Ledger / NAV settlement:** rejected actions post nothing; successful recovery posts exactly once (`repairs`/`cash`, `fuel`/`inventory`, `equipment`/`cash`); NAV machinery bucket `scoring.ts:461-462`.
- **Exact source symbols / evidence class:** all `source-verified`; runtime `not re-probed`; no guard path executed here.
- **Callers / rollback / duplicates / units:** all named helpers have live callers except `applyMachineLayUp`'s standard automatic path (guarded by `layUpRequested`, which the public tool sets); duplicate notice ids deduplicated by `core/ids.ts#uniqueNoticeId`; no path found that mints cash in the standard flow.

## Finding references

- `LCS-001`, `LCS-002`, `LCS-003`, `LCS-005`, `LCS-008`, `LCS-011`, `LCS-015` are the live guard gaps; all other forced guards hold at source level.
