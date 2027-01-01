# Stage 5 — Payroll gate (union advice)

**Verdict: Partial — the freshness-checked payroll gate is live on
`pay_payroll`, but the announced second-opinion recovery does not clear it.**
(`source-verified`)

The union rep is reachable through `consult_union_rep` or
`manage_consultation request`, its reply is exposed with confidence/suggestion
and a 90-day expiry, and `unionRepLabourBlock` gates `pay_payroll` with
`ADVICE_EXPIRED`/`BELOW_ACTION_THRESHOLD` and `enablingTool: manage_consultation`.
The gate is on wage *payment* (there is no wage-setting tool), and when the
latest advice suggests verification, calling `resolve_second_opinion` does not
release the block (F111-06).

## Evidence matrix

| Gate | Claim | Evidence | Class |
|---|---|---|---|
| Exposed | `consult_union_rep` is provider-visible and books a paid labour consult | `registry/consultation.ts:369-422` | source-verified |
| Exposed | `manage_consultation request` supports `union_rep`/`labour` | `SPECIALIST_TOPICS` `engine/consultation.ts:181` | source-verified |
| Executed | Reply arrives after 1 day and is persisted with confidence/suggestion/expiry | `SPECIALISTS.union_rep` `:86-92`; `advanceConsultationNight` `:629-834` | source-verified |
| Effective | `unionRepLabourAdvice` selects the latest resolved union reply and computes staleness | `engine/consultation.ts:1430-1474` | source-verified |
| Effective | `unionRepLabourBlock` returns `ADVICE_EXPIRED` when stale and `BELOW_ACTION_THRESHOLD` when verification/low confidence | `engine/consultation.ts:1476-1502` | source-verified |
| Effective | `pay_payroll` refuses when the block is non-null | `registry/labor-payroll.ts:51-63` | source-verified |
| Observable | `namedDeadlines` attaches the union hold to the payroll obligation | `engine/observe-alerts.ts:1135-1155` | source-verified |
| Settled/durable | Stale reply forces rebooking (`enablingTool: manage_consultation`) | `engine/consultation.ts:1482-1491` | source-verified |
| **F111-06** | `resolve_second_opinion` does not clear `unionRepLabourBlock`; block reads `suggestion`/`confidence`, not `secondOpinion` | `engine/consultation.ts:1476-1502` | source-verified |
| **F111-10** | Gate applies to wage payment (`pay_payroll`), not a wage-setting action (none exists) | `registry/labor-payroll.ts:17-63` | source-verified |

## Complete trace

- **Public tool / action**: `consult_union_rep` (brief/question, optional
  requestKey/key/letterId) and `manage_consultation action=request`
  (`specialistId=union_rep`, `topic=labour`); read via
  `manage_consultation action=status`; gate on `pay_payroll`.
- **Registration / availability**: `consultationToolEntries` order 92.65
  (`M/A/E`); `pay_payroll` in `laborPayrollToolEntries` (`M/A/E`); no predicates.
- **Handler**: `registry/consultation.ts:385` books; `labor-payroll.ts:27-63`
  calls `unionRepLabourBlock` before posting wages.
- **Engine mutation**: `requestConsultation` charges the 5,000-cent fee and
  stamps expiry; `advanceConsultationNight` resolves the reply; the block is a
  pure read.
- **Scheduler / Night caller**: `finance-system.ts:182`
  (`advanceConsultationNight`); payroll penalty Night is separate.
- **Persisted state / invariants**: `ConsultationRecord` for union_rep/labour;
  `assertConsultationState` validates shape and expiry; `pay_payroll`
  decrements `wagesPayableCents` and worker accruals.
- **Observation / alert**: `consultationAlerts` ready/expired cards; payroll
  named deadline carries `unionHold` with code/reason/enabling tool.
- **Ledger / NAV**: pay_payroll posts `labor` debit and `cash` credit plus the
  workers-comp premium; NAV falls with cash. Consultation fee posts to
  `professional_fees` debit.
- **Exact source symbols**: `unionRepLabourAdvice`, `unionRepLabourBlock`,
  `consultationAdviceFresh`, `consult_union_rep`, `pay_payroll`.
- **Evidence class**: source-verified.

## Recovery-path mismatch

`consultEnablingTool` maps `seek_second_opinion` to
`manage_consultation action=resolve_second_opinion` for all specialists
(`engine/consultation.ts:1378-1384`). For a union reply that advises
verification, that call succeeds and records `secondOpinion.cleared`, but
`unionRepLabourBlock` still returns `BELOW_ACTION_THRESHOLD` because it reads
`advice.suggestion === 'seek_second_opinion' || advice.confidence < 0.6`
(`:1492-1500`). The only recovery is booking a fresh union consult (5,000c,
1-day lag). An agent following the published enabling tool is stuck until it
rebooks.


---

**Post-remediation status (2026-12-31): Fully functional.** The open findings recorded above are implemented and verified; see the *Implementation status* section in [findings-and-fixes.md](findings-and-fixes.md) and the re-verification in [verification.md](verification.md).
