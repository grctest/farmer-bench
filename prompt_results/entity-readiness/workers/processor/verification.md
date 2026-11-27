# Verification ledger — processor counterparty

Seed `farmbench-audit-052`, ruleset `standard`, opening `buildStartingState(catalog) default opening, day 1 morning`, horizon 365 days / 1460 phase ticks.

| Claim | Evidence class | Result |
|---|---|---|
| `COUNTERPARTY.processor` exists and is pre-seeded | source-verified | `reputation.ts:18-42,383-391` |
| Multipliers at neutral 50 are exactly 1.0 | source-verified | arithmetic from `reputation.ts:106-114` |
| Processor key is not a catalog NPC | source-verified | `neighbours.json`, `landlords.json` |
| `send_to_processing` price uses processor standing | source-verified | `tools/registry/markets.ts:1268-1345` |
| `send_to_processing` writes processor standing | source-verified (absent) | no `recordBuyerSale` call in that branch |
| `recordWelfareReputation` has a live caller | source-verified (absent) | only its definition exists |
| Invariants validate reputation after each tick | source-verified | `invariants.ts:43-48,155-158` |
| A fixed-seed 365-day processor path succeeds | not re-probed | no operator authorization for dispatcher probe |
| Prior CHANGELOG standing consequences | committed-artifact | `CHANGELOG.md:5`, dated evidence only |

No `bun test`, full check chain or live model provider was invoked. No files outside this output folder were modified.
