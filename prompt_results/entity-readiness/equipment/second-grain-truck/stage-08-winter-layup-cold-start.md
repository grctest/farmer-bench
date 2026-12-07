# Stage 8 - Winter lay-up and cold start

## Stage question

Does `lay_up_machine` on the second ID post 8,500 c and get applied at Night per laid-up unit, does summer diesel in a freeze carry 0.25 risk, does cold exposure take up to 8%/night for at most 6 exposures from per-truck state, and does the Feb-Apr axle restriction apply to both?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | `lay_up_machine` provider-visible. |
| Reachable | Pass | source-verified | Shed space is finite (`SHED_SQ_FT_PER_IMPLEMENT`), so laying up both may need capacity. |
| Executed | Pass | source-verified | Tool + Night loop. |
| Effective | Pass | source-verified | Laid-up unit takes zero cold loss. |
| Observable & recoverable | Pass | source-verified | Notices; `unlay_up_machine`. |
| Settled & durable | Pass | source-verified | Per-unit counters. |
| Repeatable & economical | **Partial** | source-verified | No hard 6-exposure cap. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| 8,500 c | `src/farmbench/engine/machinery-system.ts:2318` | source-verified | Confirmed |
| Night lay-up per machine | `machinery-system.ts:2424-2525` | source-verified | Wired |
| Shed capacity gate | `src/farmbench/tools/registry/machinery-logistics.ts:1460-1471` | source-verified | Wired |
| Cold risk 0.25 / 8% | `src/farmbench/engine/machinery.ts:1491-1542` | source-verified | Confirmed |
| Decay, no 6-cap | `machinery-system.ts:2574-2593` | source-verified | Implemented as decay |
| Axle frost limit | `src/farmbench/engine/calibrated-livestock.ts:577-581`; `src/farmbench/engine/crop-haul.ts:429-446` | source-verified | Wired |

## Full trace

- Public tool: `lay_up_machine {machineId}`.
- Handler: checks shed free space and cash, posts the cost, stamps that machine.
- Engine mutation: per-unit `laidUp`/`layUpYearIndex`.
- Observation: `MACHINE_LAY_UP_NOTICE`.

## Source-verified specifics

- The machine shed is finite, so laying up two trucks plus other kit can hit `SHED_FULL`; the agent must manage space.

## Gaps

- **S2-F05 (Low)**: no 6-exposure annual cap.
