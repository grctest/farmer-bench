# Verification ledger — input supplier counterparty

Seed `farmbench-audit-052`, ruleset `standard`, opening `buildStartingState(catalog) default opening, day 1 morning`, horizon 365 days / 1460 phase ticks.

| Claim | Evidence class | Result |
|---|---|---|
| `COUNTERPARTY.inputSupplier` exists and is pre-seeded | source-verified | `reputation.ts:18-42,383-391` |
| Standing changes availability | source-verified | `input-market.ts:620-628` |
| Standing changes unit quote | source-verified | `input-market.ts:733-738` |
| Settled/cancelled orders write once | source-verified | `input-supplier-standing.ts:24-52`, `input-market.ts:392-411` |
| Reputation survives tick | source-verified | `tick.ts#runTick`, `invariants-community.ts` |
| Per-supplier identity | source-verified (absent) | one global key only |
| Fixed-seed 365-day supplier profitability | not re-probed | no dispatcher probe authorized |
| Prior CHANGELOG consequences | committed-artifact | `CHANGELOG.md:5` |

No `bun test`, full check chain or live provider was invoked. No files outside this output folder were modified.
