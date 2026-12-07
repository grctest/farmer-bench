# Stage 7 - Tools

Are the co-op actions exposed to the dispatcher by `src/farmbench/tools/registry/finance.ts`?

## Evidence matrix

| Tool | Registry entry | Phase | Class |
|---|---|---|---|
| `get_coop_equity` | `finance.ts:1806-1850` | `*` | source-verified |
| `join_coop` | `finance.ts:1851-1934` | `M/A/E` | source-verified |
| `coop_capital_call` | `finance.ts:1935-2030` | `M/A/E` | source-verified |
| `schedule_coop_capital_call` | `finance.ts:2031-2135` | `M/A/E` | source-verified |
| `record_coop_failure` | `finance.ts:2136-2172` | `M/A/E` | source-verified |
| `leave_coop` | `finance.ts:2173-2243` | `M/A/E` | source-verified |
| `pay_coop_call` | `finance.ts:2244-2326` | `M/A/E` | source-verified |
| Delivery | `deliver_to_coop` (`src/farmbench/tools/registry/community.ts`, tool body around `:520-855`) | phase-gated sale | source-verified |

## Trace

- All seven finance co-op tools are ordinary `OrderedToolDefinition` entries in `financeToolEntries`, which the registry composes.
- Every tool reports caller-supplied price/percent/date arguments in `ignoredArgs` where relevant: `get_coop_equity` ignores equity/haircut, `coop_capital_call` and `schedule_coop_capital_call` ignore call percent and due date.
- No tool has a placeholder handler; each either reads state or mutates ledger/state.
- The observation names the preferred next tool (`deliver_to_coop`, `pay_coop_call`, `schedule_coop_capital_call`, `join_coop`) from registered tool references (`observe.ts:3385-3400`).

## Result

Functional. The surface is complete for join, deliver, read, call, default-pay, failure-record and leave. Registry reachability was checked by symbol, not by a dispatcher probe.
