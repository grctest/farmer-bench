# Verification ledger — landlord Hansen (named lessor)

Seed `b041-reaudit`, ruleset `standard` (shipped catalog), opening `buildStartingState(catalog)` day 1 morning, horizon 365 days / 1460 phase ticks. No `bun test`, check chain, live provider or dispatcher probe was run.

| Claim | Evidence class | Result |
|---|---|---|
| `landlord-hansen` is catalogued (40 acres) and stamped into the opening lease | source-verified | `landlords.json:4-8`, `lease-shared.ts#NAMED_LANDLORD_ID:11`, `scenario.ts#buildStartingState` |
| Named key resolves for leases/rent/NAV | source-verified | `lease-engine.ts:1230,1499`, `community.ts:1468`, `land-auctions.ts:630`, `scoring.ts:426` |
| `open_negotiation` uses generic `COUNTERPARTY.landlord` | source-verified | `advanced-systems.ts:383-388` |
| Clawback cash-capped and coarsely triggered | source-verified | `lease-engine.ts:1315-1319`, `transfers-night.ts:317-323` |
| `trade_with_neighbour` has no kind gate | source-verified | `community.ts:720-760` |
| Drift exposure unconditional for sensitive kinds | source-verified | `community.ts#neighbourIsDriftExposed:550-568` |
| NAV prices neighbour standing; `get_community` claims no NAV effect | source-verified | `scoring.ts:399-422`, `community.ts:362` |
| Reputation survives a state update/tick | source-verified | `reputation.ts:233-242` |
| A fixed-seed 365-day landlord run succeeds | not re-probed | no operator authorization |
| Prior reports' five findings still reproduce | source-verified | re-derived by direct reads; none dropped |
| Prior CHANGELOG / agent-readiness notes | committed-artifact / historical | dated leads only |

Every stage evidence matrix uses **source-verified**, **committed-artifact**, **runtime-probed** (none here) and **historical** (prior report, lead only). No file outside this output folder was modified.
