# Stages 3-4 - Balance check and trial balance

Lens: is `assertLedgerBalanced` invoked on live posting paths, and does the agent's trial balance reflect settled postings?

## Stage 3 - Balance check

**Live callers of `assertLedgerBalanced`** (`src/farmbench/engine/ledger.ts:429-460`):

| Caller | Location | Nature |
|---|---|---|
| `postLedgerEntry` | `ledger.ts:255` | every accepted posting |
| invariant hub (`assertLedger`) | `src/farmbench/engine/state/invariants.ts:1138` | every validated tick and snapshot read |
| scripted runner reconciliation | `src/farmbench/runner/scripted.ts:1380` | result reconciliation |
| public exports | `public/engine-finance.ts:133`, `public/engine.ts:297` | library surface |

So it is not test-only. The invariant hub's call means a persisted state with an unbalanced
journal cannot survive validation, and `postLedgerEntry` refuses to create one.

**What the check proves.** Global debits == credits over account totals, and each posting's
entries balance (`ledger.ts:429-460`). It also implies `finance.cashCents` equals the cash account through the separate hub check
(`invariants.ts:1139-1141`).

**Verdict.** Works. No finding.

## Stage 4 - Trial balance

**What the code does.** `trialBalanceCents` (`ledger.ts:476-484`) maps the chart of accounts to
`accountBalanceCents`, which signs balances by the account's normal direction
(`ledger.ts:415-427`).

**Live callers.** `close_period` response (`finance-tax.ts:428`) and `get_balance_sheet`
(`finance-tax.ts:455`). The agent sees exactly the settled postings in the journal, computed
from the same state it acts on.

**Verdict.** Works. No finding.
