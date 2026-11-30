# Gate 10 — Repeatable and economical

A second run reproduces the disclosure, guard paths fail safely, and economics stay separate from support cost.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Second run | disclosure reproduces by seed | src/farmbench/providers/session.ts#runProviderDay |
| Guard safety | refusals fail safely | src/farmbench/tools/tool-codes.ts#isDomainRejectionCode |
| Install safety | boot asserts registry | src/farmbench/engine/enabling-tool-integrity.ts#assertRegisteredToolsInstalled |
| Support split | support cost separate | src/farmbench/engine/ledger.ts#CHART_OF_ACCOUNTS |
| Replay proof | second run matches first | src/farmbench/engine/facade.ts#stateHash |
| Invariant proof | invariants hold run two | src/farmbench/engine/state/invariants.ts#assertStateInvariants |
| Round-trip parity | frost gates agree round-trip | src/farmbench/engine/weather.ts#assertFrostHarvestGateParity |
| Prompt stability | slice ranking deterministic | src/farmbench/providers/prompt.ts#selectPromptAlerts |
| NAV durable | NAV stable across replay | src/farmbench/engine/scoring.ts#computeNav |
| Terminal state | run ends without harness fault | src/farmbench/engine/scheduler/index.ts#runScheduler |

Verdict: Pass

Evidence class: source-verified
