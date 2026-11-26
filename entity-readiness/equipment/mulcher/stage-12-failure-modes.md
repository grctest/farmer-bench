# Stage 12 — Failure modes and recovery

Each guard must reject specifically and non-destructively, with a disclosed next
enabling tool, and no path may mint cash, duplicate the machine or half-apply a
termination. Coverage is source-verified; several guards are missing.

## Evidence matrix

| Guard | Behavior / symbol | Class | Result |
|---|---|---|---|
| Non-trafficable ground | Active order paused `paused_weather` with trafficability reason; `trafficOverride` priced forced work | `scheduler/index.ts:552-558,725`; `carry-over.ts:458-578` | source-verified PASS |
| Missing tractor / incapable machine | `machineCapabilityVerdict` gives `MACHINE_OUT_OF_SERVICE`/`NO_CAPABLE_EQUIPMENT` but permits any machine for mulch/terminate | `machine-capability.ts:74-140` | source-verified FAIL (MUL-001) |
| Unmatched power unit | `checkMachineConfigure` only runs when caller supplies `attachmentId` | `machinery.ts:463-497`; activation `852-862` | source-verified FAIL (MUL-002) |
| Unqualified operator | `operatorQualifiedForOperation`: skill 0.5, fatigue, injury, `machine_operator` specialty for `mulch` | `scheduler/index.ts:205-264` | source-verified PASS |
| Dry tank | Fuel regime only when `fuelTankL !== undefined`; mulcher has null capacity by default | `machinery-system.ts:192-203,253-258,276-289` | source-verified FAIL (MUL-005) |
| Grounded condition | `machineGrounded` (<40) in capacity/capability/activation | `machinery.ts#machineGrounded`; `capacity.ts:91`; `machine-capability.ts:81` | source-verified PASS |
| Overdue service | Alert + shop due list only; no work gate (`machineServiceOverdue` has no callers) | `observe-alerts.ts:717-720`; `machinery.ts:406-408` | source-verified PARTIAL (MUL-011) |
| Cold start in freeze | 0.25 risk uplift and `FUEL_GELLING_RISK` notice, only in fuel regime | `machinery.ts:997-1004`; `machinery-system.ts:867-917` | source-verified PARTIAL |
| Immature cover | `terminateIntercrop` refuses <30 days with `PRECONDITION_FAILED`; `terminate_cover` yields zero N silently | `intercropping.ts:354-372`; `crop-operations.ts:979-982` | source-verified PARTIAL |
| Rejected quote | All validations precede mutation; no days/parts/cash consumed | `machinery-repair.ts:52-199` | source-verified PASS |
| Rejected sale | Lien and in-use guards precede posting | `machinery.ts:526-547`; `auction.ts:158-172` | source-verified PASS |
| Duplicate machine / cash mint | Duplicate id check; cash recomputed from ledger; `buyMachine(cashAlreadyPosted:true)` | `machinery.ts:359-363,481-483`; `applyEffects` | source-verified PASS |
| Half-applied termination | `applyFieldOperationCompletion` applies N/residue then `applyCropWorkOrderCompletion` sees no stand → no double count | `scheduler/index.ts:1623-1691` | source-verified PASS |
| Invariants through retry | `assertStateInvariants` on every tick and persisted read; unique notice ids | `invariants.ts`; `ids.ts#uniqueNoticeId` | source-verified PASS |

## Full trace

- **Public tool/action + exact schema.** All rejection paths are reached through
  the same phase-gated tools: `start_work_order`, `activate_work_order`,
  `configure_machine`, `refuel`, `repair_machine`, `lay_up_machine`,
  `sell_machine`, `terminate_crop`.
- **Registration / availability predicate.** `TOOL_REGISTRY` name uniqueness
  (`registry.ts:432-441`); `availableToolsForState` phase/domain filter (498-517).
- **Handler.** Rejections return stable codes from `tool-codes.ts#CANONICAL_TOOL_ERROR_CODES`;
  `classifyToolError` maps thrown `ToolInputError` to `VALIDATION_ERROR` with
  `harness:false` (`code-quality-improvements.md`, source in `core/errors.ts`).
- **Engine mutation.** Rejected calls return the input `state` object unchanged
  (verified per handler above). Cash is always recomputed from the ledger via
  `applyEffects`, so a rejected or double-invoked posting cannot mint money.
- **Scheduler / Night caller.** Paused orders carry `pausedReason`, `pausedDay`,
  `pausedYearIndex` and resume conditions (`work-orders.ts#pauseWorkOrder`,
  `carry-over.ts#autoResumeDecision`); observation names enabling tools
  (`repair_machine`, `activate_work_order`, `refuel`, `schedule_maintenance`).
- **Persisted state + invariants.** Unique machines, unique bound machines,
  non-negative safe-integer money and inventory are enforced on every tick and
  snapshot read (`invariants.ts:795,842,896-903`).
- **Observation / alert.** `observe-alerts.ts` publishes `MACHINE_BREAKDOWN →
  repair_machine`, `DUE_SERVICE → schedule_maintenance`, cold-start, laid-up and
  mud alerts with enabling tools (1499-1517, 717-945).
- **Ledger / NAV settlement.** Failure paths post nothing; successful retries
  post once through `applyEffects` / `postLedgerEntry`.
- **Exact symbols:** `machineCapabilityVerdict`, `checkMachineConfigure`,
  `operatorQualifiedForOperation`, `fuelBurnAgainstReserve`, `machineGrounded`,
  `machineServiceOverdue`, `pauseWorkOrder`, `autoResumeDecision`,
  `assertStateInvariants`, `uniqueNoticeId`, `canonicalToolCode`.
- **Evidence class:** source-verified; no runtime probe.

## Gate results

Exposed PASS · Reachable PARTIAL · Executed PARTIAL · Effective PARTIAL ·
Observable PASS (recovery notices) · Settled PASS · Repeatable NOT VERIFIABLE at
runtime.

**Stage verdict: partially functional.** Findings MUL-001, MUL-002, MUL-005,
MUL-006, MUL-010, MUL-011.
