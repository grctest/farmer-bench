# Stage 8 — Cancellation, penalties and failure modes

**Entity:** `accountant` · **Evidence:** source-verified only; runtime not re-probed.
**Fixed context:** seed `contractors-accountant`, ruleset `realism_v1`, canonical opening, horizon 365 days.

## Evidence matrix

| # | Claim | Evidence class | Source |
|---|---|---|---|
| 8.1 | Cancelling an unreplied request before arrival refunds the exact fee and removes the record; a notice records the cancellation | source-verified | `consultation.ts#cancelConsultation` (1529–1604), refund branch (1546–1565) |
| 8.2 | Cancelling once the reply is due (arrived but unresolved) forfeits the fee to `losses`; the money does not reappear | source-verified | `#cancelConsultation` (1541–1543), forfeit branch (1565–1577) |
| 8.3 | Cancelling a resolved request is refused with `PRECONDITION_FAILED`; an unknown id is `NOT_FOUND` | source-verified | `#cancelConsultation` (1535–1540) |
| 8.4 | For the accountant, cancellation touches no reputation counterparty | source-verified | `#cancelConsultation` (1605–1639) covers vet/agronomist/nutritionist only |
| 8.5 | Guard failures return the input state unchanged, so cash and NAV are intact | source-verified | `#requestConsultation` (375–502); `registry/consultation.ts` (205–209, 310–314) |
| 8.6 | `INSUFFICIENT_FUNDS`, `DUPLICATE_CONSULT`, `RECORD_CAP_EXCEEDED` and `UNKNOWN_SPECIALIST` are registered tool codes | source-verified | `tools/tool-codes.ts#isKnownToolCode` (989–997); `TOOL_RESULT_CODES` entries |
| 8.7 | `set_tax_election` can return `NO_BASIS`, `INVALID_ASSET_CLASS`, `ALREADY_ELECTED` or `UNSUPPORTED_ELECTION`, none of which are registered; the dispatcher turns them into `HARNESS_ERROR` | source-verified | `tax.ts#applyTaxElection` (290–377); `registry/finance-tax.ts#set_tax_election` (114–154); `dispatcher.ts#invokeToolCore` (1575–1588) |
| 8.8 | The accountant's filing marker can trigger a Night underpayment penalty and permanently blocks `file_tax_return` for the year | source-verified | `tax.ts#postUnderpaymentPenalty` (816–894); `registry/finance-tax.ts#file_tax_return` (181–194) |
| 8.9 | Two accountant replies on the same Night produce duplicate application markers and an invariant throw | source-verified | `consultation.ts#advanceConsultationNight` (731–748); `invariants-extra.ts#assertProgramsState` (1970–2008) |
| 8.10 | A refused request's structured reason is discarded by the registry | source-verified | `registry/consultation.ts` (205–209) |

## Full trace

- **Public tool/action and schema.** `manage_consultation action=cancel` with `id|requestId`; request failures return `{specialistId}`; cancel failures return `{id}`.
- **Registration and availability predicate.** `observe` / `M/A/E`.
- **Handler.** `registry/consultation.ts` cancel branch (295–315); request branch (174–210).
- **Engine mutation.** `cancelConsultation` posts the refund/forfeit and removes the record; the notice `NOTICE-CONSULT-CANCEL-<id>` is appended.
- **Scheduler/Night caller.** Not applicable to cancel; the filing/penalty consequences run at Night (`finance-system.ts` 183–184).
- **Persisted state and invariants.** Refund restores the original cash/NAV exactly; forfeiture reclassifies the expense to `losses`; both ledgers balance.
- **Observation/alert.** Cancellation notice; no enabling tool is mapped for `CONSULTATION_CANCELLED`.
- **Ledger/NAV settlement.** Refund branch: professional_fees credit / cash debit. Forfeit branch: losses debit / professional_fees credit.
- **Exact source symbols.** `cancelConsultation`, `postLedgerEntry`, `applyTaxElection`, `postUnderpaymentPenalty`, `assertProgramsState`.
- **Evidence class.** Source-verified.

## Gate verdict

- **Recoverable: partial.** Cancel before arrival is clean and exact; the refusal codes for the consult itself are specific. But the request tool hides the engine's reasons (ACC-M6), the tax-election refusal can surface as a harness error (ACC-H4), and the same-night accountant pair crashes the tick (ACC-C1).
- **Non-destructive guard failures: pass** for the consult request path itself.

## Findings

- [ACC-C1](findings-and-fixes.md#acc-c1), [ACC-H1](findings-and-fixes.md#acc-h1), [ACC-H4](findings-and-fixes.md#acc-h4), [ACC-M6](findings-and-fixes.md#acc-m6).
