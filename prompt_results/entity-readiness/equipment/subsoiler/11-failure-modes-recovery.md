# Stage 11 — Failure modes and recovery

**Stage verdict: Partially functional** — every listed refusal produces a
specific, non-destructive code with an enabling tool, and retry/rebind works;
the one unopenable path is the deep-till setting itself (SUB-01).

## Evidence matrix (refusal → code → next tool)

| Failure | Source | Code / behaviour | Recovery | Evidence class |
|---|---|---|---|---|
| Underpowered tractor | `checkMachineConfigure`, `machineCapabilityVerdict` | `IMPLEMENT_INCOMPATIBLE` with `requiredPowerHp` and `enablingTool: configure_machine`; no order mutation | bind a ≥150 hp tractor | source-verified |
| No-till / policy refusal | `createOperationWorkOrder` | `TILLAGE_SYSTEM_CONFLICT` with `tillageSystem` and `reason`; order not appended | `set_tillage_system` | source-verified |
| Wet / frozen field | `workWindowGateForOrder`, scheduler, machinery tick | `TRAFFICABILITY` (or `frozenPaused` mid-job) with `advance_one_day`; optional `trafficOverride` | wait / override | source-verified |
| Missing operator | activation/scheduler | `NO_OPERATOR`; paused operator reason; worker availability gate | `hire_worker` / `resume_work_order` | source-verified |
| Grounded / broken subsoiler | `machineCapabilityVerdict`, `createMachinerySystem` | `MACHINE_OUT_OF_SERVICE` / `MACHINE_GROUNDED`, reason `attachment is grounded or out of service`, `enablingTool: repair_machine` | `repair_machine` / `schedule_maintenance` | source-verified |
| Failed cold start | `machineCapabilityVerdict` | `COLD_START_REFUSED` (tanked unit), alert names `refuel`; winter grade clears risk | `refuel` with winter diesel | source-verified |
| Rejected repair | `repair_machine` handler | `PARTS_UNAVAILABLE`, `INSUFFICIENT_SKILL`, `OPERATOR_EXHAUSTED`, `INSUFFICIENT_CASH`, `REPAIR_ALREADY_PENDING`; state unchanged before first write | stock parts / train worker / borrow | source-verified |
| Uneconomic fuel bill | fuel pricing + tank draw | costing is charged at refuel/draw; the agent can choose not to run; no automatic rejection | plan smaller/deeper pass | source-verified |
| Failed auction | `auctionToolEntries` | `MACHINE_AUCTION_UNSOLD` + 7,500¢ once, machine retained; `reserve` disclosed | `relist_machine_auction` / lower reserve | source-verified |
| Deep-till settings | `validateToolArgs` | **`VALIDATION_ERROR` (additional properties)** instead of `INVALID_TILL_SETTINGS` — the repair-path cannot be reached at all | none | runtime-probed (validation boundary) |

## End-to-end trace

1. **Exposed** — each blocker is a provider-visible code; `repair_machine`,
   `configure_machine`, `schedule_maintenance`, `refuel`,
   `advance_one_day` and `relist_machine_auction` are the named next tools.
2. **Reachable** — an agent can hit each refusal with a bad call and read the
   code plus data.
3. **Executed** — handlers return the original state object on the refusal
   path (no condition, cash, inventory or soil write); the scheduler pauses
   rather than losing progress.
4. **Effective** — repeated activation after fixing the cause resumes cleanly
   without double fuel or double ripping (the paused order keeps its progress
   and the `lastProgressTick` guard prevents duplicate completion).
5. **Observable** — the refusal data carries a reason and enabling tool;
   observation alerts (`due_service`, `cold_start`, `machine_grounded`,
   `TRAFFICABILITY`) cite the same tools.
6. **Settled** — no rejected order posts a ledger line or mints cash; a
   rejected repair debits nothing; the failed-auction fee is once-keyed.
7. **Repeatable** — retrying a repaired machine works; the 150 hp rebind after
   swapping implements recomputes the switch time.

## Notes

- **SUB-01** means the "invalid deep settings" refusal (`INVALID_TILL_SETTINGS`)
  cannot be exercised through the public boundary; the agent instead receives a
  generic schema error for a valid deep request and a `VALIDATION_ERROR` for an
  out-of-range `depthCm`.
