# Stage 6 - Alerts

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - observations and notices |
| Reachable | Pass |
| Executed | Pass (source) - alerts built from state |
| Effective | Pass (source) - high-severity cash alert when payables exceed cash |
| Observable/recoverable | Pass - each notice names an enabling tool |
| Settled/durable | Pass (source) - notice ids stable |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Observation publishes cash flow/payables | `src/farmbench/engine/observe.ts#buildObservation` | SV |
| Named deadlines resolve with tools | `src/farmbench/engine/observe-alerts.ts#namedDeadlines` | SV |
| Notice enabling tools are validated | `#noticeEnablingTool`; `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference` | SV |
| Prompt truncation keeps critical alerts | `src/farmbench/providers/prompt.ts#truncatePromptToFloor` | SV |

## Trace

- Tool: reads.
- Availability: none.
- Mutation: none.
- Night: notices emitted by passes.
- Persisted state: notices bounded.
- Observation: alerts and deadlines.
- Ledger/NAV: none.
- Rejection: n/a.

## Notes

The observation slice is capped, but critical alerts and their enabling tools survive truncation.
