# Stage 1 — Identity and cap

## Scope

The draw is identified by a unique id under the documented prefix and cannot exceed the published cap.

## End-to-end trace

| Element | Finding | Source symbol | Evidence class |
|---|---|---|---|
| Public tool | `request_emergency_micro` is registered once, in the finance domain, phase `M/A/E`, with `amountCents`/`amount` admitted by the generated input schema | `src/farmbench/tools/registry/finance.ts` (`name: 'request_emergency_micro'`, line 590) | source-verified |
| Registry admission | `financeToolEntries` is included in `TOOL_REGISTRY`; `providerVisibleTools` filters through `isAgentAdmitted` (no `placeholder`, not `agentSafe: false`); the name index asserts uniqueness and no alias shadows this name | `src/farmbench/tools/registry.ts` (`TOOL_REGISTRY` line 882, `isAgentAdmitted` line 1000, `TOOL_BY_NAME` line 946) | source-verified |
| Handler | Validates a positive safe-integer amount, clamps with `emergencyMicroLoanDrawCents`, rejects an already-open micro-loan with `PRECONDITION_FAILED` / `OPEN_EMERGENCY_LOAN`, and calls `requestEmergencyMicro` | `src/farmbench/tools/registry/finance.ts` lines 590–694 | source-verified |
| Engine mutation | `requestEmergencyMicro` re-clamps, computes the due date (`clock.day + EMERGENCY_MICRO_PERIOD_DAYS`, rolling the crop year), increments the persisted `emergency_micro_seq`, checks the id against live loans and `term_loan_repaid:<id>` keys, then calls `issueTermLoan` | `src/farmbench/engine/finance.ts#requestEmergencyMicro` line 788; `#issueTermLoan` line 483 | source-verified |
| Id authority | Prefix constant `EMERGENCY_MICRO_LOAN_PREFIX = 'EMERG-MICRO-'`; id shape `EMERG-MICRO-<yearIndex>-<day>-<sequence>`; sequence loop breaks out after one pass if no collision | `src/farmbench/engine/credit.ts#EMERGENCY_MICRO_LOAN_PREFIX` line 123; `src/farmbench/engine/finance.ts` lines 816–837 | source-verified |
| Cap authority | `EMERGENCY_MICRO_LOAN_CAP_CENTS = 500_000` is the single cap; `emergencyMicroLoanDrawCents` returns `Math.min(requestedCents, cap)` and rejects non-finite/negative inputs; `CREDIT_PRODUCT_CAPS_CENTS.emergency_micro` references the same constant | `src/farmbench/engine/credit.ts#EMERGENCY_MICRO_LOAN_CAP_CENTS` line 88; `#emergencyMicroLoanDrawCents` line 518; `CREDIT_PRODUCT_CAPS_CENTS` line 94 | source-verified |
| Night caller | None for identity/cap. Issuance posts through the ledger at draw, not in Night | `src/farmbench/engine/finance/lending-night.ts` | source-verified |
| Observation | Draw response publishes `loanId`, `requestedCents`, `drawnCents`, `cappedCents`, `capCents`, and the due date; `emergencyMicroCreditObservation` publishes each open loan's `id` and `principalCents` | `src/farmbench/tools/registry/finance.ts` lines 663–687; `src/farmbench/engine/credit.ts#emergencyMicroCreditObservation` line 218 | source-verified |
| Ledger effect | `issueTermLoan` posts cash debit / `term_loan` credit for `drawnCents`, so a capped draw posts exactly the capped amount and never the requested excess | `src/farmbench/engine/finance.ts#issueTermLoan` lines 515–542 | source-verified |
| Invariant | `accountBalanceCents(ledger, 'term_loan') === sum(termLoans.balanceCents)`; term-loan ids are unique in `UNIQUE_ID_COLLECTIONS` | `src/farmbench/engine/state/invariants.ts` lines 1339–1344, 1459 | source-verified |

### Genuine tool exposure check

- One provider-visible name, no alias entry, no alternative writer: `rg -n "request_emergency_micro" src/farmbench` resolves only to the registry entry, the short description in `request_credit`'s product validation error, and the credit comment. `REQUESTABLE_CREDIT_PRODUCTS` excludes `emergency_micro`, so `request_credit` cannot create a parallel emergency micro path (`src/farmbench/tools/registry/finance-credit.ts` lines 118–128, 249–258).
- Generated schema is the finance-domain fallback with `amount` and `amountCents` present (`docs/reference/tools/finance-3.json` entry 0; `src/farmbench/tools/registry.ts#fallbackInputSchema`).
- Cap is enforced twice (handler and engine), so a caller cannot exceed it via either path.

### Potential reuse / second-season check

- The persisted `programsState.funds.emergency_micro_seq` increments on each draw and is included in the id. The collision loop also rejects any id found in `state.finance.termLoans` or keyed by `termLoanRepaidKey(loanId)` (`term_loan_repaid:<id>`). The committed unit test asserts a stale sequence cannot reuse a repaid id (`tests/unit/engine/emergency-micro-loan.test.ts`, "a stale sequence counter cannot reuse a repaid loan id") — committed-artifact, not re-run.

## Gate assessment

| Gate | Verdict | Note |
|---|---|---|
| Exposed | Pass (source-verified) | Exactly one registry path; no alias or shadow writer |
| Reachable | Pass (source-verified) | Schema admits `amountCents`/`amount`; handler is phase `M/A/E` and admitted |
| Executed | Pass (source-verified) | `issueTermLoan` posts cash once with the capped amount and an id |
| Effective | Pass (source-verified) | `emergencyMicroLoanDrawCents` caps both caller entry points |
| Observable / recoverable | Pass (source-verified) | `loanId` and due date published; draw rejection names an enabling tool |
| Settled / durable | Pass (source-verified) | Ledger balance ties to the loan list; id survives persisted funds |
| Repeatable / economical | Pass (source-verified) | A second draw after repayment gets a new sequence; slip is a `PRECONDITION_FAILED` while open |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| `request_emergency_micro` is the only registered draw tool | source-verified | `src/farmbench/tools/registry/finance.ts:590`; `src/farmbench/tools/registry.ts:882,945,997` |
| Cap is 500,000c and is single-sourced | source-verified | `src/farmbench/engine/credit.ts:88,94,102,518` |
| Id prefix is `EMERG-MICRO-` | source-verified | `src/farmbench/engine/credit.ts:123` |
| Id sequence is persisted and avoids repaid ids | source-verified | `src/farmbench/engine/finance.ts:816-837` |
| Draw posts exactly one cash/term-loan entry | source-verified | `src/farmbench/engine/finance.ts:483-542` |
| Reused-id regression exists (not re-run) | committed-artifact | `tests/unit/engine/emergency-micro-loan.test.ts` |

## Stage verdict

**Source-verified pass.** Identity and cap satisfy the described reality in current source. No runtime probe was performed, so success through the dispatcher is not asserted.

