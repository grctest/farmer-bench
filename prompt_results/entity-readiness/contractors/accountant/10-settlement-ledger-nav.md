# Stage 10 — Settlement, ledger and NAV

**Entity:** `accountant` · **Evidence:** source-verified only; runtime not re-probed.
**Fixed context:** seed `contractors-accountant`, ruleset `realism_v1`, canonical opening (cash 10,000,000¢), horizon 365 days.

## Evidence matrix

| # | Claim | Evidence class | Source |
|---|---|---|---|
| 10.1 | One accepted request posts exactly one balanced entry: `professional_fees` debit 20,000 / `cash` credit 20,000, memo `Consultation: Accountant` | source-verified | `consultation.ts#requestConsultation` (523–539); `SPECIALISTS.accountant.label` (61–68) |
| 10.2 | `finance.cashCents` is recomputed from the ledger in the same returned state | source-verified | `#requestConsultation` (540–547); `ledger.ts#accountBalanceCents` |
| 10.3 | The opening cash invariant holds after the post: ledger cash equals finance cash | source-verified | `state/invariants.ts#assertStateInvariants` cash check (247–248); `#assertSummaryInvariants` (243–273) |
| 10.4 | NAV's cash bucket is `finance.cashCents`, so the 20,000¢ fee lowers NAV by exactly 20,000¢ in both bases | source-verified | `scoring.ts` cash sum (839); `computeNav` (1032–1038) |
| 10.5 | `scoreFarmRun` computes profit as terminal NAV − opening NAV, so the fee is counted once in the run result | source-verified | `scoring.ts#scoreFarmRun` (1291–1367), profit at 1348 |
| 10.6 | The consultation record and its ledger posting persist across ticks and the year boundary; the annual budget is scoped by `requestedYearIndex` | source-verified | `ConsultationRecord` (214–261); `#consultationsForYear` (302–309); persistence is JSON state |
| 10.7 | A cancel posts a reversal (refund) or reclassification (forfeit); it never recharges the same consultation | source-verified | `#cancelConsultation` (1546–1577) |
| 10.8 | A separate Night posting can still charge an underpayment penalty caused by the accountant's filing marker; it is keyed `tax_penalty:<year>` and posts at most once per year | source-verified | `tax.ts#postUnderpaymentPenalty` (816–894); `finance/lending-night.ts#settlementSweepsNight` (127) |
| 10.9 | Two same-Night accountant replies can make the post-resolution state fail the programs invariant, so the Night never commits | source-verified | `#advanceConsultationNight` (731–748); `invariants-extra.ts#assertProgramsState` (1970–2008) |
| 10.10 | The projection artifact itself posts no ledger entry and has no NAV bucket | source-verified | `#advanceConsultationNight` (644–693) writes no ledger |

## Full trace

- **Public tool/action and schema.** `manage_consultation action=request|cancel`; every envelope carries `navCents` and `stateHash` (`exportToolSchemas` output schema 1204–1215).
- **Registration and availability predicate.** `observe` / `M/A/E`.
- **Handler.** `registry/consultation.ts` (174–210, 295–315).
- **Engine mutation.** Ledger posting + `finance.cashCents` (523–547); cancel posting (1546–1577).
- **Scheduler/Night caller.** The penalty/extension sweep (`lending-night.ts` 127–128) runs before `advanceConsultationNight` (`finance-system.ts` 183–184), so a marker written tonight is priced tomorrow.
- **Persisted state and invariants.** Ledger balanced (`postLedgerEntry` 175–191, 264); cash parity invariant; consultation caps.
- **Observation/alert.** Ledger day postings are visible in the observation; the consultation card shows the cost.
- **Ledger/NAV settlement.** Exactly one 20,000¢ expense + cash reduction; NAV −20,000¢; score counts it through NAV.
- **Exact source symbols.** `postLedgerEntry`, `accountBalanceCents`, `computeNav`, `scoreFarmRun`, `postUnderpaymentPenalty`.
- **Evidence class.** Source-verified.

## Gate verdict

- **Settled and durable: pass for the fee.** Posts once, balances, cash and NAV agree at the same tick, survives the year boundary, no second path recharges it.
- **Durable: partial for the deliverables.** The projection marker outlives the record and the year (ACC-M7); the tax markers have unsettled consequences (ACC-H1) and can break the Night (ACC-C1).

## Findings

- [ACC-C1](findings-and-fixes.md#acc-c1), [ACC-H1](findings-and-fixes.md#acc-h1), [ACC-M7](findings-and-fixes.md#acc-m7).
