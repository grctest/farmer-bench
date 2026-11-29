# Verification ledger — neighbour town (Milltown)

Seed `b041-reaudit`, ruleset `standard` (shipped catalog), opening `buildStartingState(catalog)` day 1 morning, horizon 365 days / 1460 phase ticks. No `bun test`, check chain, live provider or dispatcher probe was run.

| Claim | Evidence class | Result |
|---|---|---|
| `neighbour-town` is a unique catalog entity (town, 2.5 km south) | source-verified | `catalog/data/community/neighbours.json` |
| Town is donation-eligible via `DONATION_COUNTERPARTY_KINDS` | source-verified | `community.ts:88-91`, `:100-106` |
| Standing multipliers are state-derived | source-verified | `reputation.ts:106-114` |
| `trade_with_neighbour` has no kind gate | source-verified | `community.ts:720-760` |
| No town-id distance/setback gate | source-verified | `neighbour-town` only in catalog JSON; `community.ts:554-562` |
| NAV prices neighbour standing; `get_community` claims no NAV effect | source-verified | `scoring.ts:399-422`, `community.ts:362` |
| Reputation survives a state update/tick | source-verified | `reputation.ts:233-242` |
| A fixed-seed 365-day town run succeeds | not re-probed | no operator authorization |
| Prior reports' four findings still reproduce | source-verified | re-derived by direct reads; none dropped |
| Prior CHANGELOG / agent-readiness notes | committed-artifact / historical | dated leads only |

Every stage evidence matrix uses **source-verified**, **committed-artifact**, **runtime-probed** (none here) and **historical** (prior report, lead only). No file outside this output folder was modified.
