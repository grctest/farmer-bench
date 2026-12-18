# Stage 9: Failure modes and recovery

**Stage verdict: Fully functional** — evidence class **source-verified** (each rejection path read in current source). No runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | All refusals are returned by registered tools with structured `code`/`data` |
| Reachable | PASS | Each precondition can arise from a legal agent sequence in a 365-day run |
| Executed | PASS | Handler returns before mutation; no partial state written on rejection |
| Effective | PASS | Money/condition/attachment/order state unchanged on rejection |
| Observable and recoverable | PASS | Every case carries a specific code and a registered enabling tool |
| Settled and durable | PASS | Guard paths post nothing; `assertStateInvariants` runs post-invoke |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run executed |

## Complete trace

- **Public tool/action & schema:** `buy_machine`, `configure_machine`, `start_work_order`, `activate_work_order`, `refuel`, `repair_machine`, `lay_up_machine`, `sell_machine` — all registered once, provider-visible (`src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#availableToolsForState`).
- **Registration & availability predicate:** phase/domain predicates only; enabling references validated by `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference`.
- **Handler:** each guard returns `{ state, code, data }` before any `applyEffects`/machine write; see per-case symbols below.
- **Engine mutation:** none on a rejection path; idempotency keys prevent a retry from posting twice.
- **Scheduler/Night caller:** n/a (guard paths are synchronous).
- **Persisted state & invariants:** unchanged on rejection; `src/farmbench/runner/dispatcher.ts#invokeToolCore` applies `normalizeToolArgKeys` (1361), `validateToolArgs` (1362), boundary checks and `assertStateInvariants` on the admitted state (1620).
- **Observation/alert:** `src/farmbench/engine/observe-alerts.ts` converts persisted conditions into alerts with enabling tools (1097, 1668–1710).
- **Ledger/NAV settlement:** nothing posted on rejection; `src/farmbench/engine/ledger.ts#postLedgerEntry` rejects unbalanced postings, so a partial debit cannot persist.
- **Exact source symbols:** listed per case below.

## Seven enumerated failure modes (prompt section 3, stage 9)

| # | Failure | Rejection code | Enabling tool / recovery | Source symbol | Class |
|---|---|---|---|---|---|
| 1 | Missing attachment (unowned/bad selector) | `UNKNOWN_MACHINE` with `enablingTool: 'buy_machine'`; unknown implement → `IMPLEMENT_INCOMPATIBLE` | `buy_machine`, then `configure_machine` | `src/farmbench/tools/registry/machinery-configure.ts#resolveFleetBinding` 46–60; `configureMachineToolEntry` 262–275 | source-verified |
| 2 | Mismatched job (blade-only `grade`, or overload > rated) | `WRONG_ATTACHMENT` / `LOADER_OVERLOAD` with detail naming suitable tasks / load; activation path echoes `enablingTool: 'configure_machine'` | `configure_machine` with correct `subTask`/attachment | `src/farmbench/engine/application-constraints.ts#constructAttachmentGate` 2001–2036; `src/farmbench/engine/machinery.ts#checkMachineConfigure` 896–912; `src/farmbench/engine/scheduler/machine-capability.ts` 457–470 | source-verified (configure path live; activation suitability path gated by SLB-GATES-DEAD) |
| 3 | Grounded site / grounded machine | `Work window` refusal with `enablingTool`; `MACHINE_OUT_OF_SERVICE` with `reason: 'grounded_until_serviced'` and `enablingTool: 'repair_machine'` for condition < 40 | resolve trafficability or `repair_machine`/`schedule_maintenance` | `src/farmbench/engine/machinery.ts#machineGrounded` 722–724, `#GROUNDED_CONDITION` 651; `src/farmbench/engine/machinery-system.ts` 335–344, 541–549; `machinery-configure.ts` 103–114 | source-verified |
| 4 | Empty tank | `fuelBurnAgainstReserve` reports `dry`; order paused with `FUEL_RESERVE_LOW` / usable-L readout; no wear or hours accrued on that tick | `refuel` (yard tank 2,000 L, reserve 5 L) | `src/farmbench/engine/machinery.ts#fuelBurnAgainstReserve` 1493–1519, `#lowFuelReserveObservation` 1470, `#refuelTank` 613; `src/farmbench/engine/machinery-system.ts` 413–420, 511–517 | source-verified |
| 5 | Breakdown | `rollBreakdown` sets `outOfService: true`, `readyTick`, `partsStatus`, `workshopJobId`; bound order paused as operator-held with reason `machine breakdown` | `repair_machine`, then `activate_work_order` | `src/farmbench/engine/machinery.ts#rollBreakdown` 446, `#breakdownHazard` 301, `#machineRepairQuote` 1129; `src/farmbench/engine/machinery-system.ts` 476–509, 541–549 | source-verified |
| 6 | Cold-start refusal | `coldStartRisk = 0.25` on a summer-diesel loader in freezing weather; alert `machine:cold_start:<id>` with `enablingTool: 'refuel'`; laid-up units exempt | `refuel` with winter diesel or `lay_up_machine` | `src/farmbench/engine/machinery.ts#coldStartFailureRisk` 1589–1595, `#COLD_START_UPSET_PCT` 1585; `src/farmbench/engine/observe-alerts.ts` 1668–1677; `src/farmbench/engine/machinery-system.ts` 368–373 | source-verified |
| 7 | Lien-blocked sale | `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool: 'release_lien'`; auction path uses same `lienSaleGuard` | `pay_off_lien` / `release_lien`, then retry sale | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` 1489–1503; `src/farmbench/tools/registry/machinery-auction.ts` 196–203, 463–466; `src/farmbench/engine/lender.ts#lienSaleGuard` | source-verified |

## Recovery quality

- All seven rejections are **specific** (named code + reason/fields), **non-destructive** (early return before mutation; no ledger post) and **recoverable** (a registered enabling tool is named). **source-verified.**
- Duplicate-equipment purchase returns `DUPLICATE_EQUIPMENT` with `enablingTool: 'sell_machine'` (machinery.ts 963–969); repeated identical orders replay idempotently from the persisted order marker (924–957).
- Enabling-tool hints are validated against the live registry (`src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference`), so an agent never follows a phantom tool.

## Findings

No stage-specific open finding. Caveat: case 2's activation-time suitability/overload branch is currently unreachable (SLB-GATES-DEAD, stage 3), but the configure-time refusal and exact-attachment activation gate remain live. Back to the [pack index](README.md).
