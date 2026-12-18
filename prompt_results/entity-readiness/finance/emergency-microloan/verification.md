# Verification and limits — emergency microloan (re-run 2026-12-18)

## What was checked (source-verified)

Read first, as the prompt requires: all non-test Markdown directly under `lat.md/`
(excluding `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and
`CHANGELOG.md`. Implementation map treated as current: `lat.md/tool-catalog.md`,
`lat.md/tool-plumbing.md`, `lat.md/tools.md`. Focus docs: `lat.md/finance.md#Credit and
debt`, `lat.md/finance-night.md`, `lat.md/enterprise-economics.md#Upkeep, insurance, and
lending`, `lat.md/scoring.md`.

Current source read and traced:

- `src/farmbench/engine/credit.ts` — cap (`:88`), prefix (`:123`), period rate/days
  (`:126,129`), annual equivalents (`:135-146`), `#openEmergencyMicroLoan`,
  `#emergencyMicroLoanNextChargeDay`, `#emergencyMicroCreditObservation`,
  `#emergencyMicroDistressReason`, `#emergencyMicroLoanInterestCents`,
  `#emergencyMicroLoanDrawCents`, `#creditRatePct` emergency branch,
  `#recordLoanDefaultConsequences`.
- `src/farmbench/engine/finance.ts` — `#issueTermLoan`, `#termLoanDefaultSettled`,
  `#accrueTermLoanInterest`, `#accrueEmergencyMicroInterest`, `#serviceDueTermLoans`,
  `#requestEmergencyMicro`, `#termLoanRepaidKey`, `#repayTermLoan`.
- `src/farmbench/tools/registry/finance.ts` — `#request_emergency_micro`,
  `#repay_term_loan`, `#refinance_loan`, `#get_credit_status`; single registration of
  the draw tool and refusal by `request_credit` (`finance-credit.ts:192`).
- `src/farmbench/tools/input-schema-fallbacks.json` and
  `src/farmbench/tools/input-schema-fallbacks.ts` — `amount`/`amountCents` aliases and
  `repay_term_loan` `loanId`/`loan_id` keys.
- `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight`,
  `src/farmbench/engine/finance/compliance-night.ts` (due reminders),
  `src/farmbench/engine/observe-alerts.ts` (due deadline),
  `src/farmbench/engine/observe.ts` (`emergencyLoan` projection),
  `src/farmbench/engine/state/invariants.ts` (ledger/loan parity, defaulted-loan
  retention), `src/farmbench/engine/scoring.ts#computeNav` (NAV debt bucket),
  `src/farmbench/engine/lender.ts` (refinance constants).

## What was deliberately not run

| Item | Status |
|---|---|
| `bun test`, full check chain, CI | Not run (operator forbids tests) |
| Fixed-seed public-dispatcher probe | Skipped — no explicit operator authorization; runtime behavior **not re-probed** |
| Live model provider / LLM API | Not invoked |
| Source / test / catalog / config / `lat.md` edits | None made; only files in this report folder were written |

Persona record for any future evidence: seed `1`, default ruleset, standard opening
scenario, 365-day horizon with 4 phases/day. Committed artifacts were not used to
establish current status; the prior report in this folder was treated as a historical
lead only.

## Evidence classes used

| Class | Used for |
|---|---|
| source-verified | Every stage matrix row, complete trace, and all four findings |
| committed-artifact | None used to prove current behavior |
| runtime-probed | None — explicitly absent |
| historical | Prior report IDs (EM-D, EM-A) and prompt EM-01/EM-02/EM-04 notes, all cross-checked against current source |

## Limitations of a source-only audit

- The code paths prove the draw/cap/accrual/repay/default structure and the
  impossibility of a caller-supplied rate or forged cash; they do **not** prove that a
  dispatcher call succeeds for a particular seed, that a given 365-day run reaches a
  particular NAV, or that no provider-schema edge case exists in a live session.
- EM-REFI is established statically: the `refinance_loan` handler accepts a micro id
  and builds a prefix-inheriting replacement. A live call was not executed.
- EM-COMPOUND is established as a latent base mismatch (the ordinary flow services the
  loan on the first charge day); no claim is made that a run actually overcharged.
- Economic viability remains **Not verifiable**: the rate is provisional and no
  authorized fixed-seed run was performed.

## Confidence

High on identity/cap, distress gate, Night wiring, due-day servicing, default memory and
NAV reconciliation (all direct symbol reads). High on EM-REFI reachability from source.
Medium on EM-COMPOUND (arithmetic clear, reachability limited to the standard flow).
Low on economic outcomes because no runtime evidence exists.
