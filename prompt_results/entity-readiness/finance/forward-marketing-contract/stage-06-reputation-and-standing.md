# Stage 6 — Reputation and standing — forward marketing contract

Verdict: **Functional**. `recordDefaultReputation` remembers buyer defaults and standing multipliers price contracts from persisted state. Evidence: source-verified.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| Buyer standing consumed at sales | source-verified | `buyer-standing.ts#getBuyerStanding` (v6) | present |
| Default remembered | source-verified | `reputation.ts#recordDefaultReputation` | present |
| Multipliers state-derived | source-verified | `reputation.ts` | present |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | contract signing/settlement |
| Exact schema | no caller standing label |
| Registration / availability | markets domain |
| Handler | resolves buyer standing from state |
| Engine mutation | default markers on missed delivery |
| Scheduler/Night caller | standing update at settlement |
| Persisted state / invariants | reputation |
| Observation / alert | standing notices |
| Ledger / NAV settlement | standing-linked terms |
| Exact source symbols | `getBuyerStanding`, `recordDefaultReputation` |
| Evidence class | source-verified |

## Findings raised here
None.
