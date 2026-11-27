# Findings and fixes — `operating line`

## OL-01 — Medium — caller-forged filing flags in `get_credit_status`

- **Finding:** `src/farmbench/tools/registry/finance.ts:992-999` reads `cashFlowProjectionFiled`, `farmPlanFiled`, `newStorage`, `promotionalRateOffered`, `downPaymentPct` from `args` regardless of `whatIf`, while rating/product/amount are gated at `:972-988`. The displayed `creditDecision` can therefore claim eligibility the persisted state does not support. Settlement (`finance-credit.ts:196-218`) derives the same flags from state, so this is materially misleading observation rather than a cash mint.
- **Fix:** move the five keys inside the `whatIf` branch and add them to `ignoredArgs` otherwise (`finance.ts:965-988`).
- **Positive regression:** filed documents in state yield the recorded decision; **negative:** forged `cashFlowProjectionFiled: true` outside `whatIf` is ignored and echoed.

## OL-02 — Medium — reputation terms multiplier not wired into lending

- **Finding:** `reputation.ts#reputationTermsMultiplier` (`:112-114`) has live callers in `buyer-standing.ts`, `elevator.ts`, `consultation.ts`, `input-market.ts` but none in `credit.ts#creditRateBps` (`:677-686`) or `finance/lending-night.ts#interestAccrualNight` (`:78-84`). Defaults are remembered via `applyCreditRatingEvent` and `recordLoanDefaultConsequences` (`credit.ts:428-500`), but lender standing does not widen the rate.
- **Fix:** read `getReputationScore(state, LENDER_REPUTATION_KEY)` and apply `reputationTermsMultiplier` to the line rate in `interestAccrualNight`, or document the multiplier as buyer-side only.
- **Positive regression:** a lender default raises the next draw's rate; **negative:** neutral standing keeps prime + published rating spread.

## OL-03 — Medium — fractional draw classified as harness fault

- **Finding:** `finance.ts#borrowOperatingLine` (`:237`) accepts any `amountCents > 0`; `tools/registry/finance.ts:270` uses `numberArg` with no integer check; `ledger.ts#validateEntries` (`:411-415`) requires positive safe integers, so a fractional draw throws `TypeError`, which `tool-codes.ts#classifyToolError` maps to `HARNESS_ERROR`.
- **Fix:** validate `Number.isSafeInteger(amountCents)` in the tool and engine and throw `ToolInputError` → `VALIDATION_ERROR`.
- **Positive regression:** integer draw posts one balanced pair; **negative:** fractional draw returns `VALIDATION_ERROR` with unchanged cash/debt.

## OL-04 — Medium — credit disbursement can fall outside the scored horizon

- **Finding:** `finance-credit.ts:379-382` schedules disbursement at `current day + decision.lagDays` (up to 60 days, `credit.ts:162-175`) with no `day 365` guard, unlike machinery's `LEAD_TIME_EXCEEDS_HORIZON` (`registry/machinery.ts:1000-1015`). A late request can charge a guarantee fee now and schedule cash after the season.
- **Fix:** add a horizon check in `request_credit` returning `LEAD_TIME_EXCEEDS_HORIZON`-style code with `disbursementDay`/`enablingTool`.
- **Positive regression:** an early request disburses within the year; **negative:** a day-360 request is refused with no fee posting.

## OL-05 — Medium — entity economics not evidenced

- **Finding:** no seed-1 operating-line driver or published net-interest figure; `README.md:3-5` limits the scripted artifact to reproducibility evidence.
- **Fix:** add a driver/lens in `runner/lifecycle-drivers.ts` / `runner/scenario-library.ts` publishing recomputed interest cost and two-year standing continuity.
- **Positive regression:** recomputed cost matches ledger and standing persists; **negative:** caller rate cannot alter it.

## Verified present (no finding)

`DEFAULT_PRIME_PCT = 8.0` (`credit.ts:686`), `EMERGENCY_MICRO_LOAN_CAP_CENTS = 500,000` (`:78`), `creditDecision` eligibility (`credit.ts:215-273`), nightly rate/accrual/rollover (`finance/lending-night.ts:64-189`), covenant thresholds/day 306 and lien gate (`lender.ts:66-88,661-691,795+`), default memory (`credit.ts:490-500`), balanced ledger (`ledger.ts:141-168`), `computeNav` liabilities and invariant hub.
