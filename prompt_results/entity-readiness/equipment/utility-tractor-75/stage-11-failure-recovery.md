# Stage 11 — Failure modes and recovery

## Stage question

Are the named failure modes specific, non-destructive, and recoverable through an actionable next tool, and does a rejected work order roll back without consuming hours, cash or inventory?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|------|---------|----------------|------|
| Exposed | Pass | source-verified | Every mode has a code |
| Reachable | Pass | source-verified | Modes arise from state, not forged args |
| Executed | Pass | source-verified | Refusals return the original state |
| Effective | Pass | source-verified | Enabling tool names the recovery |
| Observable & recoverable | Pass | source-verified | Codes enumerated below |
| Settled & durable | Pass | source-verified | No partial writes on refusal |
| Repeatable & economical | Pass | source-verified | Retry after the enabling action |

## Evidence matrix

| Failure mode | Code | Location | Recovery |
|--------------|------|----------|----------|
| Breakdown | `machine breakdown` pause + `outOfService` | `src/farmbench/engine/machinery-system.ts:559-573` | `repair_machine` |
| Empty tank | `FUEL_EMPTY` | `src/farmbench/engine/scheduler/machine-capability.ts:285-299` | `refuel` |
| Dry mid-pass | `machine refuel — tank dry` | `machinery-system.ts:591-600` | `refuel` |
| Grounded field | `MACHINE_GROUNDED` | `machinery-system.ts:641-652` | `repair_machine` / `schedule_maintenance` |
| Frozen ground | `FROZEN_GROUND` | `machinery-system.ts:629-640` | `get_field_status`, resume |
| Cold-start refusal | `COLD_START_REFUSED` | `machine-capability.ts:266-284` | `refuel` winter grade |
| Overdue service | `DUE_SERVICE` | `machine-capability.ts:246-256` | `schedule_maintenance` |
| Overdue tyres | `TYRES_UNCALIBRATED` | `machinery-system.ts:1401-1411` | `calibrate_equipment` |
| Missing parts (yard) | `PARTS_UNAVAILABLE` | `src/farmbench/tools/registry/machinery-repair.ts:205-226` | buy spare parts / dealer repair |
| Lien-blocked sale | `SALE_REQUIRES_LIEN_RELEASE` | `src/farmbench/tools/registry/machinery.ts:1471-1485` | `release_lien` |
| Rejected configure | `IMPLEMENT_INCOMPATIBLE` | `src/farmbench/engine/machinery.ts:896-922`; `machinery-configure.ts:256-262` | correct power/attachment |
| Lay-up without shed | `NO_COVERED_STORAGE` / `SHED_FAILED` / `SHED_FULL` | `src/farmbench/tools/registry/machinery-logistics.ts:1441-1471` | build/repair shed |

## Full trace

- Public tools: the failing tool plus its enabling tool.
- Handler: every refusal branch returns `{ state, code, data }` with the original `state`; e.g. configure returns before `machines[index]` is written (`machinery-configure.ts:256-262`).
- Engine mutation: none on refusal.
- Scheduler / Night: paused orders keep `status: paused_operator`; no hours are added.
- Observation: notices carry `enablingTool` (`src/farmbench/engine/observe-alerts.ts` mapping, e.g. `SPRAYER_UNCALIBRATED: 'calibrate_equipment'` at `:3276`).
- Ledger / NAV: no posting on refusal.
- Invariants: refusal returns a valid state; `assertStateInvariants` runs only after effects.

## Source-verified specifics and gaps

- The utility tractor has no lien-bearing financing path in the starting fleet, but a `buy_machine` financed purchase can create a term loan; the lien gate then applies.
- No rejection path was observed that consumes hours, cash or inventory before returning.
- No runtime probe was performed; this is a source-level rollback argument, not an executed one.
