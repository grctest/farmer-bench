# Stage 12 — Failure modes and recovery

**Stage verdict: Fully functional** (with the HOE-01 partial gate cross-referenced from stage 10). Evidence class: `source-verified` (guards, codes, rollback). No runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | All machinery/work-order tools registered once with exact codes. |
| Reachable | PASS | Guards fire before any mutation; enabling tools disclosed. |
| Executed | PASS | Handlers return early with specific codes; batch rollback restores state/transcript. |
| Effective | PARTIAL | All forced guards are specific and non-destructive except the row-spacing/canopy auto-dispatch path (HOE-01, stage 10). |
| Observable and recoverable | PASS | `TOOL_RESULT_CODES` + `isKnownToolCode`; codes name enabling tools. |
| Settled and durable | PASS | No minted cash, duplicated asset or half-applied pass; invariants post-call and per tick. |
| Repeatable and economical | NOT RE-PROBED | Static only. |

## Complete trace

| Element | Value / source |
|---|---|
| Public tool / action | `buy_machine`, `configure_machine`, `start_work_order`, `activate_operation_work_order`, `refuel`, `repair_machine`, `schedule_maintenance`, `lay_up_machine`, `sell_machine`, auction tools. |
| Registration / availability | Single registrations in `TOOL_REGISTRY`; `providerVisibleTools()`/`isAgentAdmitted`; `normalizeToolArgKeys` + `validateToolArgs` at `dispatcher.ts:1361–1362`. |
| Handler | Early-return refusals with typed codes (`src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES`); `rejectedToolEnvelope` for harness faults. |
| Engine mutation | Refusals occur before `applyEffects`/state writes; idempotent replay via once-keys and issued-id high-water marks. |
| Scheduler / Night caller | `runTick` asserts invariants each tick; `invokeToolCore` asserts post-call invariants at `dispatcher.ts:1620`. |
| Persisted state / invariants | Unchanged on refusal; `assertStateInvariants` covers uniqueness, non-negativity, finance, machine seams. |
| Observation / alert | Specific codes with `enablingTool`: `INSUFFICIENT_CASH`→`borrow_operating_line`, `MACHINE_GROUNDED`→`repair_machine`, `SAFETY_BLOCK`, `ROW_SPACING_MISMATCH`, `CANOPY_CLOSED`, `QUOTE_REJECTED`, `SALE_REQUIRES_LIEN_RELEASE`→`release_lien`. |
| Ledger / NAV settlement | Balanced postings only on success; no cash mint or asset duplication on retry. |

## Guard-by-guard status (all source-verified)

| Forced guard | Refusal / consequence | Recovery |
|---|---|---|
| Mud | `weatherWearMultiplier ×2.5`; trafficability gate holds unless `trafficOverride` | `get_field_status`, wait or disclose override |
| Frost | `soilTrafficabilityReason === 'frozen'` → `FROZEN_GROUND` pause; ×1.6 wear if forced | `get_field_status`, `resume_work_order` |
| Misaligned rows | `ROW_SPACING_MISMATCH` at explicit activation (HOE-01: absent on auto-dispatch) | replant/zones, then activate |
| Closed canopy | `CANOPY_CLOSED` at explicit activation; injury booked at completion on auto-dispatch | earlier window / `manage_work_windows` |
| Unqualified operator | `operatorQualifiedForOperation` → `NO_OPERATOR`/`OPERATOR_EXHAUSTED` | `hire_worker`/`train_worker` |
| Missing tractor | `machineCapabilityVerdict` → `IMPLEMENT_INCOMPATIBLE` | `buy_machine`/`configure_machine` |
| Dry tank | `fuelBurnAgainstReserve` → order paused `machine refuel — tank dry` | `refuel` (Low RH-DRY-ENABLER: no structured enablingTool) |
| Grounded machine | `machineGrounded` → `MACHINE_GROUNDED` pause | `repair_machine`/`schedule_maintenance` |
| Overdue service | `SERVICE_DUE` / `machineServiceOverdue` | `schedule_maintenance` |
| Cold start | `coldStartFailureRisk` 0.25; `MACHINE_COLD_EXPOSURE` notice | `lay_up_machine`/winter diesel |
| Rejected quote / sale | `QUOTE_REJECTED`, `LEASED_MACHINE`, `SALE_REQUIRES_LIEN_RELEASE` | `release_lien`/`terminate_lease` |

## Resolved since prior audit

- Post-call invariants and alias normalization resolved (COMMON-03 / "invariants only at effect boundaries").
- No cash-mint or asset-duplication path found in the guarded cases; `buyMachine` refuses double purchase, `machineId` and `workOrderId` come from persisted high-water sequences, and `postLedgerEntry` rejects unbalanced postings.

## Findings

Cross-reference: **HOE-01** (Medium) and **RH-DRY-ENABLER** (Low) are the only guard/recovery gaps; both are booked in `findings-and-fixes.md`.

Back to the [pack index](README.md).
