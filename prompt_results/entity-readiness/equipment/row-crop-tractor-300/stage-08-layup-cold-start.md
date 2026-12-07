# Stage 08 — Winter lay-up and cold start

## Stage question

Does lay-up post 8,500¢ and run at Night, does summer diesel in a freeze carry 0.25 risk and refuse, and is exposure loss capped at six nights?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|------|---------|----------------|------|
| Exposed | Pass | source-verified | Lay-up tools |
| Reachable | Pass | source-verified | Shed + cash |
| Executed | Pass | source-verified | Tool and Night |
| Effective | Partial | source-verified | Cold-start refusal real; cap absent |
| Observable & recoverable | Pass | source-verified | Codes |
| Settled & durable | Pass | source-verified | State |
| Repeatable & economical | Partial | source-verified | Unrequested spend |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Cost | `src/farmbench/engine/machinery-system.ts:2318` | source-verified | 8,500 |
| Tool | `src/farmbench/tools/registry/machinery-logistics.ts:1394-1615` | source-verified | Confirmed |
| Night | `machinery-system.ts:679-681, 2404-2527` | source-verified | Confirmed |
| Automatic | `machinery-system.ts:2404-2407` | source-verified | Hard-coded |
| No cash guard | `machinery-system.ts:2457-2474` | source-verified | Confirmed |
| Cold risk | `src/farmbench/engine/machinery.ts:1494-1500` | source-verified | 0.25 |
| Refusal | `src/farmbench/engine/scheduler/machine-capability.ts:266-284` | source-verified | `COLD_START_REFUSED` |
| Exposure | `machinery.ts:1525-1542`; `machinery-system.ts:2534-2593` | source-verified | No six-night cap |

## Full trace

- Tool: lay-up/unlay.
- Handler: shed/cash/busy/post/stamp.
- Engine: Night lay-up then exposure.
- Scheduler: laid-up refusal.
- Observation: status.
- Ledger / NAV: 8,500¢; condition.
- Invariants: optional state.

## Source-verified specifics and gaps

- **RC300-01:** six-exposure cap absent.
- **RC300-02:** automatic lay-up spends without request or funds check.
- No runtime probe.
