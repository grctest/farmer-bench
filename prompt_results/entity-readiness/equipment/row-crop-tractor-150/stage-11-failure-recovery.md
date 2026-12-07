# Stage 11 — Failure modes and recovery

## Stage question

Are the named failures specific, non-destructive and recoverable, and does a rejected order roll back without consuming hours, cash or inventory?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|------|---------|----------------|------|
| Exposed | Pass | source-verified | Codes exist |
| Reachable | Pass | source-verified | State-driven |
| Executed | Pass | source-verified | Refusals return original state |
| Effective | Pass | source-verified | Enabling tool named |
| Observable & recoverable | Pass | source-verified | See table |
| Settled & durable | Pass | source-verified | No partial writes |
| Repeatable & economical | Pass | source-verified | Retry after fix |

## Evidence matrix

| Mode | Code | Location | Recovery |
|------|------|----------|----------|
| Breakdown | `machine breakdown` | `src/farmbench/engine/machinery-system.ts:559-573` | `repair_machine` |
| Empty tank | `FUEL_EMPTY` | `src/farmbench/engine/scheduler/machine-capability.ts:285-299` | `refuel` |
| Grounded | `MACHINE_GROUNDED` | `machinery-system.ts:641-652` | repair/maintenance |
| Frozen | `FROZEN_GROUND` | `machinery-system.ts:629-640` | field status |
| Cold start | `COLD_START_REFUSED` | `machine-capability.ts:266-284` | winter `refuel` |
| Overdue service | `DUE_SERVICE` | `machine-capability.ts:246-256` | `schedule_maintenance` |
| Overdue planter | `PLANTER_UNCALIBRATED` | `machinery-system.ts:1264-1277` | `calibrate_equipment` |
| Missing parts | `PARTS_UNAVAILABLE` | `src/farmbench/tools/registry/machinery-repair.ts:205-226` | parts/dealer |
| Lien sale | `SALE_REQUIRES_LIEN_RELEASE` | `src/farmbench/tools/registry/machinery.ts:1471-1485` | `release_lien` |
| Rejected configure | `IMPLEMENT_INCOMPATIBLE` | `src/farmbench/engine/machinery.ts:896-922` | correct pairing |
| Tier not qualified | `TIER_NOT_QUALIFIED` | `src/farmbench/tools/registry/machinery.ts:842-854` | `manage_workforce` certify |

## Full trace

- Tool: failing action.
- Handler: returns `{state, code, data}` before mutation.
- Engine: none.
- Scheduler: paused order retains status.
- Observation: `enablingTool`.
- Ledger / NAV: none.
- Invariants: state valid.

## Source-verified specifics and gaps

- The T2 certification refusal is a legitimate prerequisite, not hidden state, because the enabling tool and certification name are returned.
- No runtime probe.
