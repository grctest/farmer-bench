# Stage 5 — Freeze

Gate: every tool after the terminal condition returns a bankruptcy code; no further
mutation; second recovery impossible. Verdict: **PASS with caveat** (mutation freeze is
real; `get_*`/`reflect` remain callable by design — FSA-04).

| Element | Evidence (source-verified) |
|---|---|
| Public tool + schema | All registered tools; post-terminal behaviour defined by `isTerminatedCallBlocked` (`runner/invoke-guards.ts:18`: blocked unless name is `reflect` or starts with `get_`) |
| Registration / availability | `availableTools(session)` returns `[]` when bankrupt (`runner/dispatcher.ts:1768`) — while invoke still permits `get_*`/`reflect` (FSA-04 inconsistency) |
| Handler | Dispatcher: `bankruptcyReason !== null && isTerminatedCallBlocked(name)` → `BANKRUPT` envelope with reason, before phase/availability checks (`dispatcher.ts:1286`). Guard comment states both entry points share `invokeToolCore` ordering |
| Engine mutation | None post-freeze for blocked calls; read tools return state unchanged |
| Scheduler / Night caller | `phase-advance.ts:319` stops advancement when `isBankrupt`; provider day loop breaks on bankrupt state (`dispatcher.ts:1484`) |
| Persisted state / invariants | Terminal reason derives from persisted counters (Stage 1); `assertStateInvariants` (`state/invariants.ts:118`) still validates the frozen state |
| Observation | `get_insolvency_status` remains readable post-freeze (by design — audits keep working) |
| Ledger / NAV | Score basis forced to liquidation (`scoreFarmRun`, `scoring.ts:1041`); no second `terminalSettlementPosting` call site exists (one per attempt, `attempt.ts:554`) |
| Exact symbols | `isBankrupt`, `bankruptcyReason`, `isTerminatedCallBlocked`, `availableTools` |

**Reality:** no post-terminal mutation path was found for mutating tools, and a second
recovery cannot be collected because settlement never posts into state at all
(Stage 3) — the prompt's literal "every tool returns a bankruptcy code" is false for
`get_*`/`reflect`, which succeed deliberately.
