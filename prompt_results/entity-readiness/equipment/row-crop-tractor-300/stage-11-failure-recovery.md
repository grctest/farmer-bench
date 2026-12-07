# Stage 11 — Failure modes and recovery

## Stage question

Are the named failures (including a 21-day acquisition that arrives too late) specific, non-destructive and recoverable, with rollback?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|------|---------|----------------|------|
| Exposed | Pass | source-verified | Codes |
| Reachable | Pass | source-verified | State-driven |
| Executed | Pass | source-verified | Refusals return state |
| Effective | Pass | source-verified | Enabling tool |
| Observable & recoverable | Pass | source-verified | Table |
| Settled & durable | Pass | source-verified | No partial writes |
| Repeatable & economical | Pass | source-verified | Retry |

## Evidence matrix

| Mode | Code | Location | Recovery |
|------|------|----------|----------|
| Breakdown | `machine breakdown` | `src/farmbench/engine/machinery-system.ts:559-573` | repair |
| Empty tank | `FUEL_EMPTY` | `src/farmbench/engine/scheduler/machine-capability.ts:285-299` | refuel |
| Grounded | `MACHINE_GROUNDED` | `machinery-system.ts:641-652` | repair/service |
| Frozen | `FROZEN_GROUND` | `machinery-system.ts:629-640` | field status |
| Cold start | `COLD_START_REFUSED` | `machine-capability.ts:266-284` | winter refuel |
| Service | `DUE_SERVICE` | `machine-capability.ts:246-256` | schedule |
| Missing parts | `PARTS_UNAVAILABLE` | `src/farmbench/tools/registry/machinery-repair.ts:205-226` | parts/dealer |
| Lien sale | `SALE_REQUIRES_LIEN_RELEASE` | `src/farmbench/tools/registry/machinery.ts:1471-1485` | release_lien |
| Configure | `IMPLEMENT_INCOMPATIBLE` | `src/farmbench/engine/machinery.ts:896-922` | correct pairing |
| Tier | `TIER_NOT_QUALIFIED` | `src/farmbench/tools/registry/machinery.ts:842-854` | certify |
| Late order | `LEAD_TIME_EXCEEDS_HORIZON` | `src/farmbench/tools/registry/machinery.ts:959-974` | order earlier / used / lease |

## Full trace

- Tool: failing action.
- Handler: returns original state and code.
- Engine: none.
- Scheduler: pause.
- Observation: `enablingTool`.
- Ledger / NAV: none.
- Invariants: valid state.

## Source-verified specifics and gaps

- The horizon refusal is the correct fail-safe for a 21-day lead; it prevents an order that could never deliver in the year.
- No runtime probe.
