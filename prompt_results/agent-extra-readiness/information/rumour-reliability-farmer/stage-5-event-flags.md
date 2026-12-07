# Stage 5 — Event flags

Does attending an event grant a knowledge flag that reaches the decision path?

## Evidence matrix

| Check | Result | Evidence |
| --- | --- | --- |
| Attendance validates phase, hours, cash | Yes | `attendEvent` `src/farmbench/engine/info-network.ts:539-578` |
| Duplicate attendance blocked | Yes | `info-events.ts:50-56` |
| Flag persisted | Yes | `info-events.ts:71-79` |
| Flag reaches a live consumer | Yes, but only advice fidelity | `adjustedRiskRate(1, knowledgeFlags)` `src/farmbench/tools/registry/info-advice.ts:565` |
| Flag changes a risk rate or work order | **No** | no other caller of `knowledgeFlagReduction`/`adjustedRiskRate` outside `info-advice.ts` |

## Trace

- Tool/schema: `attend_event` `info-events.ts:27`.
- Handler: `attendEvent` then `payCash` and `withInfo`.
- Engine mutation: `knowledgeFlags` array grows.
- Persisted state: `extendedSystems.infoNetwork.knowledgeFlags`.
- Observation/alert: flags echoed in result (`info-events.ts:81-84`).
- Ledger/NAV: fee debited through `payCash` (`info-events.ts:66-70`).
- Source symbol: `src/farmbench/engine/info-network.ts#attendEvent`, `#adjustedRiskRate`.
- Evidence class: source-verified.

Verdict: Partially functional. The flag is persisted and consumed, but only by advice fidelity (F1).
