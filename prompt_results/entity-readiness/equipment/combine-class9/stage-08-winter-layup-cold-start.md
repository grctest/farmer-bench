# Stage 8 - Winter lay-up and cold start

## Stage question

Does `lay_up_machine` post 8,500 c and get applied at Night, does summer diesel in a freeze carry 0.25 risk, and does cold exposure take up to 8%/night for at most 6 exposures a year from persisted state?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | `lay_up_machine` provider-visible. |
| Reachable | Pass | source-verified | Machine shed in opening. |
| Executed | Pass | source-verified | Tool + Night pass. |
| Effective | Pass | source-verified | Laid-up = zero cold loss. |
| Observable & recoverable | Pass | source-verified | Notices; `unlay_up_machine`. |
| Settled & durable | Pass | source-verified | Persisted counters. |
| Repeatable & economical | **Partial** | source-verified | No hard 6-exposure cap. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| 8,500 c | `src/farmbench/engine/machinery-system.ts:2318` | source-verified | Confirmed |
| Night lay-up | `machinery-system.ts:679-681,2404` | source-verified | Wired |
| Cold risk 0.25 | `src/farmbench/engine/machinery.ts:1491-1500` | source-verified | Confirmed |
| 8% cap | `machinery.ts:1525-1542` | source-verified | Confirmed |
| Decay, no 6-cap | `machinery-system.ts:2574-2593` | source-verified | Implemented as decay |

## Full trace

- Public tool: `lay_up_machine`.
- Engine mutation: `applyMachineLayUp`, `applyMachineColdExposure` at Night.
- Observation: `MACHINE_LAID_UP`, `MACHINE_COLD_EXPOSURE`.
- Ledger/NAV: one 8,500 c posting; cold loss reduces resale.

## Source-verified specifics

- Winter diesel sets risk to 0; summer diesel below freezing sets 0.25.

## Gaps

- **C9-F05 (Low)**: no 6-exposure annual cap.
