# Stage 7: Settlement

**Agent goal:** confirm that a waiver fee or rate step-up is posted to the ledger and changes cash, and that the default settlement is not notice-only.

## The settlement chain

| Step | Symbol | Evidence |
| --- | --- | --- |
| Fee posting | `postLedgerEntry` | `ledger.ts` 150-...: validates entries, requires debits = credits (175-191), appends a monotonic `POST-` id (215-256). The covenant posting is debit `professional_fees` / credit `cash` (lender.ts 1157-1173). |
| Cash projection | `accountBalanceCents` | `ledger.ts` 418; covenant handler writes `finance.cashCents` from `accountBalanceCents(ledger, 'cash')` (lender.ts 1174-1180). |
| Ledger/cash parity | `assertFinance` | `invariants.ts` 247 requires `accountBalanceCents(ledger,'cash') === finance.cashCents`. |
| Rate step-up | `lender_spread_step_up_pts` | Written at lender.ts 1194-1199; read at lending-night.ts 71-85 and added to the spread. |
| Default | `recordLoanDefaultConsequences` | `credit.ts` 667-677 → `applyCreditRatingEvent` (637-658) + `recordDefaultReputation`. |

## What works

- **The waiver fee is a real settlement.** It is a balanced double-entry posting, it changes the cash account and `finance.cashCents`, and the ledger/cash parity invariant is kept. It is not a memo or a notice-only record.
- **The rate step-up settles into interest.** The operating-line rate is `DEFAULT_PRIME_PCT + (rating spread + stepUpPts + packageSpreadPts) × standingFactor` (lending-night.ts 78-85). The step-up is therefore a real price change on the next Night's accrual.
- **Idempotency is marker-based.** Once a breach has both a breach marker and a waiver marker it is not charged again (lender.ts 1131-1140), so the fee does not repeat every Night.
- **The default posts no unbalanced entry.** It calls a reputation/rating path, not a ledger mint.

## Gaps

- **The default marker is unread outside the covenant function (M7).** No tool, Night pass or scoring path consumes `covenant_default:<year>`; `enforcementActive` in `get_lender_status` uses live breach results or `defaultedLoanId` (finance.ts 1764-1767). The "line in default" message is therefore a label; the line is not frozen or called.
- **Duplicate cure markers break settlement (H4).** See [06-remedy-probe.md](06-remedy-probe.md): a second waiver charge appends a duplicate `lender_cure_by:<year>:313`, which the state invariant rejects at Night close.
- **Step-up is not observable (L5).** `get_lender_status` reports the package spread (`persistedSpreadPts`, finance.ts 1674-1677) but not `lender_spread_step_up_pts`, so an agent cannot reconcile the rate it is charged.
- **The fee can overdraw cash (L7).** There is no cash guard and no accrual fallback, so the settlement can create or deepen a negative cash balance.

## Verdict

Cash settlement of the waiver fee and rate settlement of the step-up both work end to end. Default settlement does not settle anything beyond rating/reputation, and the cure-marker duplicate can abort the Night. Findings: H4, M7, L5, L7.
