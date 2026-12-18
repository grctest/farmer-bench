# Stage 8 - Cancellation, penalties and failure modes

Fixed evidence parameters: seed `farmbench-audit-equipment-dealer-01`, ruleset `realism_v1` (difficulty `standard`, observability `full`), opening `buildStartingState`, horizon 365 days / 1,460 ticks. Source-only; runtime **not re-probed**. Labels: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.

## Scope

Do cancelling an order, a failed quote and a returned machine have defined, non-destructive outcomes with auction/relist fees applied? Are rejection codes (insufficient cash, wrong phase, duplicate order) specific, and can a failed path mint cash or deliver a machine without payment?

## Evidence matrix

| Seam | Public tool/action and exact schema | Registration and availability predicate | Handler and engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation/alert | Ledger/NAV settlement | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Cancel undelivered order | `cancel_machine_order { machineId }` | machinery, phase `M/A/E` | reverses the loan principal + accrued interest, reverses the equipment purchase, removes machine and loan; no cancellation penalty | none | balanced ledger; invariants after | returns `cancelled`, `loanId`, reversed amounts | cash returns to its pre-order level (untouched loan) | `src/farmbench/tools/registry/machinery.ts#cancel_machine_order` (1317-1455) | source-verified (committed-artifact: ED-06) |
| Cancel after partial repayment | as above | as above | `principal = machine.purchaseCostCents`, not `loan.balanceCents`; term_loan over-debited -> invariant rejection | none | `assertLedger` requires ledger term_loan = loan balances | dispatcher `VALIDATION_ERROR` `INVARIANT_VIOLATION` | no state change (fails closed) | `src/farmbench/tools/registry/machinery.ts#cancel_machine_order` (1362-1365), `src/farmbench/engine/finance.ts#repayTermLoan` (854-952), `src/farmbench/engine/state/invariants.ts#assertLedger` (1262-1270) | source-verified (EQD-06) |
| Cancel delivered order (return) | same tool | as above | delegates to `sell_machine`, whose proceeds net 3% commission + 15,000c transport through `auctionSettlement` | none | auction listings for the machine closed | `returned: true`, `settlementBasis: 'auctionSettlement'` | cash proceeds, equipment credit, gain/loss | `src/farmbench/tools/registry/machinery.ts#cancel_machine_order` (1339-1361), `#sell_machine` (1460-1604) | source-verified |
| Failed auction quote | `settle_machine_auction` | phase `M/A/E` | reserve failure: status `not_sold`, 7,500c fee posted once, `relistCostCents` stamped; relist free | none | `machineAuctions[]` invariant | `sold:false`, `reason:'reserve_not_met'`, `relistFeeCents` | `contractor_expense` debit / cash credit 7,500 | `src/farmbench/tools/registry/machinery-auction.ts#settle_machine_auction` (234-290), `#relist_machine_auction` (388-512) | source-verified (committed-artifact: `tests/dealer-quote.test.ts`) |
| Failed repair/sale guards | `repair_machine`, `sell_machine` | `M/A/E` | `REPAIR_ALREADY_PENDING` while a repair owns the machine; `ALREADY_SETTLED` on a once-key hit; `MACHINE_AT_FULL_CONDITION`; `PARTS_UNAVAILABLE`; `INSUFFICIENT_CASH`; `MACHINE_IN_USE`; `SALE_REQUIRES_LIEN_RELEASE`; `LEASED_MACHINE` | Night repairs complete | once-key `repairLedgerOnceKey`; machine `readyTick` | specific codes with enabling tools | no posting on refusal | `src/farmbench/tools/registry/machinery-repair.ts#repair_machine` (92-496), `src/farmbench/tools/registry/machinery.ts#sell_machine` (1466-1604) | source-verified |
| Wrong phase | dispatcher | `M/A/E` tools at Night | `PHASE_NOT_ALLOWED` with `reason: 'night is non-interactive'`, `enablingTool: end_phase` | n/a | none | specific envelope | none | `src/farmbench/runner/dispatcher.ts#invokeToolCore` (1242-1262) | source-verified |
| Duplicate order | `buy_machine` | `M/A/E` | `DUPLICATE_EQUIPMENT`, `DUPLICATE_MACHINE`, `DUPLICATE_FINANCING`, `ALREADY_LISTED`, `AUCTION_STATE` | none | none | specific codes | none | `src/farmbench/tools/registry/machinery.ts` (958-969, 1109-1118), `src/farmbench/tools/registry/machinery-auction.ts` (64-77, 402-420) | source-verified |
| No mint on failure | dispatcher | session | a handler that refuses returns the input state; the dispatcher checks invariants before commit; `postLedgerEntry` rejects unbalanced entries | n/a | `assertStateInvariants` | rejection | none | `src/farmbench/runner/dispatcher.ts#invokeToolCore` (1555-1640), `src/farmbench/engine/ledger.ts#postLedgerEntry` (150) | source-verified |

## Full trace

1. `cancel_machine_order` is the recovery path for an undelivered order. For an untouched financed order it reverses both the loan and the purchase and restores cash exactly (committed ED-06 test). If the loan was partially repaid first, the reversal assumes the original principal and over-debits `term_loan`; the ledger invariant rejects the state and the dispatcher reports an invariant violation instead of cancelling (EQD-06). Post-purchase option/repair debits are not reversed at all.
2. A delivered order is "returned" through the auction settlement: commission and transport are charged and the machine leaves the fleet.
3. A failed auction reserve is the only dealer penalty: 7,500c posted exactly once, and relisting is free. Successful auctions net commission and transport.
4. Every rejection inspected is specific (`INSUFFICIENT_CASH`, `NO_OPERATOR`, `DUPLICATE_*`, `LOAN_LIMIT_EXCEEDED`, `NO_NEW_CREDIT`, `LEAD_TIME_EXCEEDS_HORIZON`, `PHASE_NOT_ALLOWED`, `REPAIR_ALREADY_PENDING`, `ALREADY_SETTLED`, ...) with an enabling tool where one applies.
5. No failed path inspected mints cash or delivers a machine without payment: refusals return the input state and the dispatcher validates before commit; the cancel reversal is balanced; the failed-sale fee is cash out.

## Gate verdicts

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | **Pass** | Cancel/list/settle/relist/repair are all registered. |
| Reachable | **Pass** | Phase and state gates are explicit. |
| Executed | **Pass (source-verified)** | Real reversals and postings. |
| Effective | **Partial** | Cancel works only while the loan is untouched. |
| Observable/recoverable | **Partial** | Specific codes generally, but the post-repayment cancel surfaces a generic invariant violation. |
| Settled/durable | **Pass (source-verified)** | Balanced and once-keyed. |
| Repeatable/economical | **Partial** | Fee-once behavior is repeatable; the cancel edge is not. |

## Findings touched

- EQD-06 (Medium): cancel after partial loan repayment.
- EQD-14 (Low): undelivered machines accepted by repair/calibrate/sale/auction.
- EQD-13 (Low): failed-sale fee account.

## Verdict

**Partial** (source-verified). Failure modes are defined, specific and non-minting in the common paths, with the post-repayment cancel edge as the material exception. No runtime claim is made.
