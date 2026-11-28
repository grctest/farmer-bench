# Verification ledger — processor counterparty

Seed `farmbench-audit-052`, ruleset `standard`, opening `buildStartingState(catalog) default opening, day 1 morning`, horizon 365 days / 1460 phase ticks. No `bun test`, check chain, live provider or dispatcher probe was run.

| Claim | Evidence class | Result |
|---|---|---|
| `COUNTERPARTY.processor` exists and is pre-seeded | source-verified | `reputation.ts:28`, `#createReputationState:383-391` (`Object.values(COUNTERPARTY)`) |
| Neutral 50 yields price 1.0 and terms 1.0 | source-verified | arithmetic from `reputation.ts#reputationPriceMultiplier:106-109`, `#reputationTermsMultiplier:112-114` |
| Processor is not a catalog NPC | source-verified | `catalog/data/community/neighbours.json`, `landlords.json` (no processor id) |
| `send_to_processing` prices with processor standing | source-verified | `tools/registry/markets.ts:1268-1271`, applied `:1344-1346` |
| `send_to_processing` writes processor standing | source-verified (absent) | success state `:1393-1406` has no reputation write |
| `recordWelfareReputation` has a live caller | source-verified (absent) | only `reputation.ts:325` definition; delegates to `recordProcessorStanding` |
| `recordProcessorStanding` has a live caller | source-verified | `tools/registry/programs.ts:990` (ecosystem clawback) |
| `reputationTermsMultiplier` has live callers | source-verified | `buyer-standing.ts:115`, `elevator.ts:1193`, `consultation.ts:524`, `logistics.ts:1929` |
| Observation exposes a counterparty slice | source-verified | `observe-views.ts:1030-1042`; `observe.ts#SalesObservation` |
| Reputation survives an immutable state update | source-verified | `reputation.ts#adjustReputation:233-242`; `invariants.ts` reputation checks |
| A fixed-seed 365-day processor path succeeds | not re-probed | no operator authorization for a dispatcher probe |
| Prior CHANGELOG standing consequences | committed-artifact | `CHANGELOG.md`, dated evidence only |

Every stage evidence matrix in this folder uses these four labels: **source-verified**, **committed-artifact**, **runtime-probed** (none here), **historical** (prior stale report, lead only). No file outside this output folder was modified.
