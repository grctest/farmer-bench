# Stage 5 - Freeze

After the terminal condition the dispatcher refuses every mutating tool with a `BANKRUPT` code; reads and `reflect` remain callable so the run can be audited and closed.

## Evidence matrix

| Gate | Public tool / action + schema | Registration and availability | Handler | Engine mutation | Night / scheduler caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Freeze | every tool call | Dispatcher | `invokeToolCore` guards | `isTerminatedCallBlocked(name)` true for any name that is not `reflect` and does not start with `get_` | - | - | Rejection envelope `BANKRUPT` with the reason | No posting | `src/farmbench/runner/dispatcher.ts:1207-1216`; `src/farmbench/runner/invoke-guards.ts#isTerminatedCallBlocked` | source-verified |
| Guard order | Same | Same | Same | ROUND_BUDGET_EXHAUSTED -> PAYLOAD_TOO_LARGE -> UNKNOWN_TOOL -> TOOL_NOT_AVAILABLE -> BANKRUPT -> PHASE_NOT_ALLOWED -> LIMIT_REACHED | - | - | - | - | `src/farmbench/runner/invoke-guards.ts:1-12` | source-verified |
| Read still works | `get_insolvency_status` | Order 36.5 | Read handler | Allowed after termination (`get_` prefix) | - | - | Reports reason and advisory settlement | - | `src/farmbench/tools/registry/finance.ts:1654-1700` | source-verified |
| No revival | - | - | - | No tool clears `finance` failure counters or the bankruptcy reason; the terminal manifest is written once | - | - | - | - | `src/farmbench/season/attempt.ts#terminalSettlementPosting` | source-verified |

## Walk decision

- Every tool after the terminal condition returns a bankruptcy code and no
  further mutation occurs: **present** for mutating tools (reads are
  deliberately exempt and documented).
- Fully functional: **yes**.
