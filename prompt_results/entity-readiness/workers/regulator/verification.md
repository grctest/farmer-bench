# Verification ledger — regulator counterparty

Seed `farmbench-audit-052`, ruleset `standard`, opening `buildStartingState(catalog) default opening, day 1 morning`, horizon 365 days / 1460 phase ticks.

| Claim | Evidence class | Result |
|---|---|---|
| `COUNTERPARTY.regulator` exists and is pre-seeded | source-verified | `reputation.ts:18-42,383-391` |
| Violation writers are live | source-verified | `compliance.ts:369,489`, `finance/compliance-night.ts:119` |
| Regulator score changes buyer price and terms | source-verified | `buyer-standing.ts:53-72,100-116` |
| `recordViolationReputation` hit is −12/−4 | source-verified | `reputation.ts:276-279` |
| One-hit-per-day guard in `adjustReputation` | source-verified (dead) | reason/kind mismatch at `:217-220` |
| Regulator marks survive tick | source-verified | `tick.ts#runTick`, `invariants-community.ts` |
| Fixed-seed 365-day regulator profitability | not re-probed | no dispatcher probe authorized |
| Prior CHANGELOG consequences | committed-artifact | `CHANGELOG.md:5` |

No `bun test`, full check chain or live provider was invoked. No files outside this output folder were modified.
