# Stage 08 — Winter lay-up and cold start

## Stage question

Does lay-up post 8,500¢ and run at Night, does summer diesel in a freeze carry 0.25 risk and refuse, and is exposure loss bounded at 8%/night for six nights?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|------|---------|----------------|------|
| Exposed | Pass | source-verified | `lay_up_machine`, `unlay_machine` |
| Reachable | Pass | source-verified | Covered shed + cash |
| Executed | Pass | source-verified | Tool and Night pass |
| Effective | Partial | source-verified | Cold-start refusal real; six-night cap absent |
| Observable & recoverable | Pass | source-verified | Explicit codes |
| Settled & durable | Pass | source-verified | Lay-up/exposure state |
| Repeatable & economical | Partial | source-verified | Unrequested automatic spend |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Cost | `src/farmbench/engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS` (`:2318`) | source-verified | 8,500 |
| Tool | `src/farmbench/tools/registry/machinery-logistics.ts:1394-1615` | source-verified | Posts and stamps |
| Night caller | `machinery-system.ts:679-681`, `#applyMachineLayUp` (`:2404-2527`) | source-verified | Confirmed |
| Automatic | `machinery-system.ts:2404-2407` | source-verified | Hard-coded true |
| No funds guard | `machinery-system.ts:2457-2474` | source-verified | Confirmed |
| Cold risk | `src/farmbench/engine/machinery.ts#coldStartFailureRisk` (`:1494-1500`) | source-verified | 0.25 |
| Cold-start refusal | `src/farmbench/engine/scheduler/machine-capability.ts:266-284` | source-verified | `COLD_START_REFUSED` |
| Exposure formula | `machinery.ts#machineColdExposureLossPct` (`:1525-1542`) | source-verified | ≤8% |
| Exposure application | `machinery-system.ts:2534-2593` | source-verified | Decays; no cap |
| Six-exposure cap | none | source-verified (absence) | Missing |

## Full trace

- Tool: `lay_up_machine` / `unlay_machine`.
- Handler: shed checks, cash, busy, post, stamp.
- Engine: Night lay-up then cold exposure.
- Scheduler: laid-up machine refused at activation.
- Observation: status `laidUp`, `coldStartRiskPct`; notices.
- Ledger / NAV: 8,500¢; condition loss.
- Invariants: optional state.

## Source-verified specifics and gaps

- **RC150-01:** no six-exposure cap.
- **RC150-02:** automatic lay-up spends without request; no cash check.
- The 150 hp tractor has a 250 L diesel tank and is in the cold-start regime (`fuelTankL` stamped).
- No runtime probe.
