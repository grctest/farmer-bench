# Stage 3 - Rating event

Verdict: **fully functional at source level**.

`applyCreditRatingEvent` reads the persisted rating and writes one
`credit_rating:<band>` marker; underwriting and pricing read it back.

## Evidence matrix

| Item | Value |
| --- | --- |
| Engine authority | `applyCreditRatingEvent` `src/farmbench/engine/credit.ts:511`, built on `applyRatingEvent` `:478` |
| Reader | `creditRatingFromApplications` `credit.ts:457` (default `B`) |
| Callers | `recordLoanDefaultConsequences` `credit.ts:540`, reached from `finance.ts:631` (term-loan service) and `lender.ts:1085` (covenant default) |
| Consumers | `request_credit` `finance-credit.ts:211,292-316,387`; `creditProductAvailable` `credit.ts:652`; `lenderStandingBand` `lender.ts:1167` |
| Persisted state | `programsState.applications` (single marker, previous markers removed at `credit.ts:524-527`) |
| Observation | denial/approval data carries `availabilityReason`; rating visible via `get_credit_status` |
| Ledger/NAV | none directly; affects rates and eligibility |
| Evidence class | source-verified |

## Trace

1. A defaulting loan calls `recordLoanDefaultConsequences`, which applies the
   `defaulted_loan` rating event and records reputation (`credit.ts:540-550`).
2. `applyRatingEvent` moves one band toward `D` for damaging events and one
   band toward `A` for improving events (`credit.ts:493-501`).
3. The marker is rewritten in place, so the last rating wins and the list
   cannot accumulate conflicting bands (`credit.ts:520-531`).
4. `request_credit` reads the rating and blocks `D` outright
   (`finance-credit.ts:297-299`), passes it to `creditDecision` and
   `creditRateBps` (`:311-316`, `:387-391`).

Gap: the operating-line draw and the standing band do not consult it (CLS-01,
CLS-02), and the distress path writes the marker inline (CLS-03).
