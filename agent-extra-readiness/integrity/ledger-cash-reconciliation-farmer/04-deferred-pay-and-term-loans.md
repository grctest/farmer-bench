# Stage 4 — Deferred pay and term loans

## Question

Do deferred pay and term loans post through the ledger and remain reconciled until their Night settle point?

## Intended contract (docs)

`lat.md/finance.md#Credit and debt:21-23` names `borrowOperatingLine`, `issueTermLoan`, `accrueInterest`, `serviceDueTermLoans`, `syncDebt`, and the `termLoans` balance. `lat.md/invariants.md#Invariant hub:11` says the hub checks "term loans to `termLoans`".

## What works

- `issueTermLoan` (`src/farmbench/engine/finance.ts:163`) is live via `request_emergency_micro` (`tools/registry/finance.ts:236`) and machine financing (`tools/registry/machinery.ts:338`). The `--seed 1` posting probe created a micro loan: cash `10060000 → 10310000`, `termLoans: 1`, `reconciled: true`.
- The hub check at `src/farmbench/engine/state/invariants.ts#assertLedger:696-711` verifies `accountBalanceCents(ledger, 'term_loan') === sum(finance.termLoans.balanceCents)` (`:702-710`), alongside the cash equality (`:699`).
- Night loan processing is live: `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight:55-84` runs `accrueInterest`, `accrueTermLoanInterest`, `accrueEmergencyMicroInterest`, `serviceDueTermLoans`, and can draw the operating line on negative cash; it is invoked by `finance-system.ts:117-118`.

## What is broken or missing for an AI agent

- **There is no direct term-loan tool.** The finance tool list has `borrow_operating_line`, `repay_operating_line`, `request_emergency_micro`, and `refinance_loan`, but no `issue_term_loan`/`take_term_loan`. A term loan is only reachable through the capped emergency micro path or machinery financing, so the persona's "take term loans" action is not generally exposed.
- **`syncDebt` is dead.** `src/farmbench/engine/finance.ts#syncDebt:71` is named in `lat.md/finance.md#Credit and debt:23` ("reconciles balances") but has zero references outside its definition (grep across `src/`). The reconciliation it claims is not performed by any live caller.
- Debt servicing and interest are Night-only (`finance-system.ts:85-87`), so between postings the term-loan and cash figures can age unchecked under the Night-close cadence (Stage 7).

## Fix

Expose a public `issue_term_loan` tool (or document machinery financing as the sole term-loan path), remove or wire `syncDebt`, and add a `termLoansCents` view plus per-phase balance check to `Observation`.

## Evidence citations

`lat.md/finance.md#Credit and debt`, `lat.md/invariants.md#Invariant hub`; `src/farmbench/engine/finance.ts#issueTermLoan:163`, `#syncDebt:71`; `src/farmbench/engine/state/invariants.ts#assertLedger:696-711`; `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight:55-84`; `src/farmbench/engine/finance-system.ts:85-87`, `:117-118`; `tools/registry/finance.ts:142-271`; `--seed 1` `evidence/posting-seed1.json`.
