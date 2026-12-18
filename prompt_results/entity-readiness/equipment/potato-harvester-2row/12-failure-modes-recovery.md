# Stage 12 — Failure modes and recovery

**Stage verdict: Fully functional.** Evidence: **source-verified**. No runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | all guard codes registered in `tool-codes.ts#TOOL_RESULT_CODES` and returned by handlers |
| Reachable | PASS | each rejection names a provider-visible enabling tool |
| Executed | PASS | dispatcher normalizes args, validates, invokes, checks invariants post-call |
| Effective | PASS | rejected calls leave state/hours/cash/inventory unchanged; non-destructive retries |
| Observable and recoverable | PASS | specific codes + notices; batch rollback restores state and transcript |
| Settled and durable | PASS | no half-applied lift, no minted cash, no duplicated asset; invariants hold |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run; guard paths inspected statically |

## Complete trace

- **Public tool/action:** `buy_machine`, `lease_machine`, `configure_machine`, `activate_work_order`, `refuel`, `repair_machine`, `calibrate_equipment`, `lay_up_machine`, `sell_machine`, `hire_contractor`.
- **Registration/availability:** registry + `availableToolsForState`; `validateToolArgs`/`normalizeToolArgKeys` at the invoke boundary.
- **Handler:** each guard returns `{state, code, data}` without mutation; `runner/dispatcher.ts#invokeToolCore` classifies agent mistakes as `VALIDATION_ERROR` and handler faults as `HARNESS_ERROR`, checks invariants on post-invoke state, and rolls back batches.
- **Effective guards (symbols/codes):**
  - Lead not cleared → `LEAD_TIME_EXCEEDS_HORIZON` / `MACHINE_NOT_DELIVERED` (`equipmentLeadTimeDays`, `machineDelivered`).
  - Wrong crop scope → `CROP_SCOPE_MISMATCH`/`IMPLEMENT_INCOMPATIBLE` (`headerCoversCrop`, `machineCapabilityVerdict`).
  - Full store → `BIN_FULL` notice + requeue (bushel-only caveat, stage 10).
  - Mud/frost/stones → wear uplift, `frozen_ground` pause, stone damage; trafficability hold with enabling tool.
  - Unqualified operator → `NO_OPERATOR`/`OPERATOR_EXHAUSTED`/`TIER_NOT_QUALIFIED` (`machineTierAllowedFor`, scheduler operator gates).
  - Dry tank → `machine refuel — tank dry` pause (`fuelBurnAgainstReserve`).
  - Grounded machine → `MACHINE_OUT_OF_SERVICE` (`machineGrounded`); overdue service → `DUE_SERVICE` (`machineServiceOverdue`).
  - Cold start → `coldStartRiskPct` notice; `lay_up_machine`/`unlay_machine` non-destructive transitions.
  - Rejected quote / sale → zero-gain repair refusal, `SALE_REQUIRES_LIEN_RELEASE`, `MACHINE_IN_USE`, `LEASED_MACHINE`.
- **Scheduler/Night caller:** paused orders carry `pausedReason`/`pausedDay` and resume via `resume_work_order` or auto-resume after repair.
- **Persisted state/invariants:** `assertStateInvariants` post-invoke; `assertNoCatalogReferences` in dispatcher.
- **Observation/alert:** enabling tools on every rejection (e.g., `refuel`, `repair_machine`, `calibrate_equipment`, `lay_up_machine`, `release_lien`, `cancel_work_order`, `buy_machine`).
- **Ledger/NAV:** no posting on any rejection; retries post exactly once via once-keys.

## Entity-specific checks

- No path mints cash, duplicates the asset, half-applies a lift or strands a queued order in the inspected handlers/guards; repair/sale once-keys and order markers prevent replay double-posting.
- `assertStateInvariants` runs post-invoke, so corruption is rejected before commit (resolved item).

## Findings

No stage-specific finding. Back to the [index](README.md).
