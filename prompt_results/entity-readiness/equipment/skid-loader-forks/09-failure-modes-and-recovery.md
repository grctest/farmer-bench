# Stage 9 — Failure modes and recovery

Question: for a missing attachment, a mismatched job, a grounded site, an empty
tank, a breakdown, a cold-start refusal and a lien-blocked sale — is each
rejection specific, non-destructive and recoverable?

## Verdict gate

**Mostly functional** (source-verified). Each is a structured refusal with an
actionable enabling tool and leaves state unchanged, except the silent
same-year construct no-op (`F-SLF-05`).

## Evidence matrix

| Case | Refusal code | Enabling path / recovery | Non-destructive? | Source | Evidence |
|---|---|---|---|---|---|
| Missing attachment — configure bind | `UNKNOWN_MACHINE` (`enablingTool: 'buy_machine'`) when the forks row is not owned | buy the forks, then reconfigure | yes — returns input state | `machinery-configure.ts#resolveFleetBinding` | source-verified |
| Missing attachment — scoped construct order | `IMPLEMENT_INCOMPATIBLE` (`enablingTool: 'configure_machine'`) when `requiredAttachmentId` is not the effective attachment | `configure_machine` with the forks, or `buy_machine` | yes | `machine-capability.ts#machineCapabilityVerdict` | source-verified |
| Mismatched job (non-construct) | `NO_CAPABLE_EQUIPMENT` (`enablingTool: 'configure_machine'`) when bound unit has no `construct` capability; e.g. a `till` order on the loader/forks | bind a capable machine | yes | `machine-capability.ts#machineCapabilityVerdict` | source-verified |
| Grounded site / machine | machine condition < 40 → order paused with `MACHINE_GROUNDED` notice; binding returns `MACHINE_OUT_OF_SERVICE` (`enablingTool: 'repair_machine'`) | `repair_machine` / `schedule_maintenance` restores condition | yes — no mutation on refused calls | `machinery.ts#machineGrounded`, `#GROUNDED_CONDITION`; `machinery-system.ts`; `resolveFleetBinding` | source-verified |
| Empty tank | Night pauses active order with `machine refuel — tank dry`; dry tick does not accrue wear/hours; `refuel` tool restores `fuelTankL` | `refuel` | yes — wear/fuel skipped on dry tick | `machinery-system.ts#createMachinerySystem` (`fuelDraw.dry`) | source-verified |
| Breakdown | machine `outOfService = true`, `readyTick = tick + repairDowntimeDays`; order paused with `machine breakdown`; `repair_machine` claims it and resumes paused orders | `repair_machine` (or shop job), completion resumes paused order via `repairResumeWorkOrderIds` | yes — second claim returns `REPAIR_ALREADY_PENDING` | `machinery-system.ts`; `machinery-repair.ts`; `machinery.ts#machineRepairQuote` | source-verified |
| Cold-start refusal | `COLD_START_REFUSED` (`enablingTool: 'refuel'`) when freezing + summer diesel; `winterDiesel: true` clears it | refuel with winter diesel or lay up | yes | `machine-capability.ts`; `machinery.ts#coldStartFailureRisk` | source-verified |
| Lien-blocked sale | `SALE_REQUIRES_LIEN_RELEASE` (`enablingTool: 'release_lien'`) on direct sale, list, settle and relist | `release_lien`, then retry sale | yes — state unchanged | `machinery.ts#sell_machine`; `machinery-auction.ts`; `engine/lender.ts#lienSaleGuard` | source-verified |
| Leased sale | `LEASED_MACHINE` (`enablingTool: 'terminate_lease'` on direct sale; "return at lease expiry" on list/relist) | return at expiry / terminate lease | yes | `machinery.ts#sell_machine`; `machinery-auction.ts` | source-verified |
| Sale while in use | `MACHINE_IN_USE` (`enablingTool: 'cancel_work_order'`) | cancel the order, then sell | yes | `machinery.ts#sell_machine`; `machinery-auction.ts` | source-verified |
| Service overdue | `DUE_SERVICE` (`enablingTool: 'schedule_maintenance'`) at binding/configure | `schedule_maintenance` (or shop service) resets clocks | yes | `machinery-configure.ts#resolveFleetBinding`; `machinery.ts#machineServiceOverdue` | source-verified |
| Construct while service due / laid up / leased-expired | `DUE_SERVICE` / `MACHINE_LAID_UP` / `MACHINE_NOT_DELIVERED` with enabling tool | service, unlay, or buy | yes | `resolveFleetBinding` | source-verified |
| Same-year repeat construct | **No refusal code**: `applyStructureConstruction` returns `applied: false`; `applyFieldOperationCompletion` discards it, order completes silently | Wait for next crop year | **yes but silent** | `infrastructure-assets.ts#applyStructureConstruction`; `crop-operations.ts#applyFieldOperationCompletion` | source-verified (defect `F-SLF-05`) |

## Complete trace

- **Public tools**: the refusal appears in the envelope of
  `configure_machine`, `activate_work_order`, `start_work_order`, `sell_machine`,
  `list_machine_auction`, `repair_machine`, `schedule_maintenance`, `refuel`.
- **Registration / availability**: all are in the registry and phase-gated.
- **Handler**: each returns `{ state (unchanged), code, data: { enablingTool,
  reason, ... } }`.
- **Engine mutation**: none on rejection paths; recovery paths mutate as
  described.
- **Scheduler / Night caller**: pauses with reason; Night continues to check
  recovery.
- **Persisted state / invariants**: no partial writes on refusals.
- **Observation / alert**: notices (`MACHINE_GROUNDED`, dry tank, breakdown)
  and alerts (cold start, condition, mud) disclose the state.
- **Ledger / NAV**: no postings on refusal; recovery posts repair/fuel costs.
- **Evidence class**: source-verified.

## Gaps recorded

- `F-SLF-05` (Medium): the same-year repeat construct is silent rather than a
  coded refusal.
- `F-SLF-02` (High): a `subTask`/overload misuse cannot be attempted at all
  through the provider surface, so its refusal path is unreachable.
