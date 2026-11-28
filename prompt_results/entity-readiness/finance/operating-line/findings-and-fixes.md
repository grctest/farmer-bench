# Findings and fixes — `operating line`
Severity: Critical = core-loop blocker/state corruption/money mint; High = advertised capability dead or materially misleading; Medium = partial mechanic/hidden state/material friction; Low = localized schema/doc drift.
## Open findings
### OL-01 — Medium — Caller-forged filing flags in `get_credit_status`

- **Finding:** `tools/registry/finance.ts:991-998` reads `cashFlowProjectionFiled`, `farmPlanFiled`, `downPaymentPct`, `newStorage`, `promotionalRateOffered` from `args` even when `whatIf` is false, while rating/product/amount are gated at `:972-988`. The displayed `creditDecision` can claim eligibility the persisted state does not support. Settlement derives the same flags from state (`finance-credit.ts`), so this is materially misleading observation rather than a cash mint. **source-verified.**
- **Fix (exact symbols):** Move the five keys inside the `whatIf` branch and add them to `ignoredArgs` otherwise (`finance.ts:965-988`).
- **Positive regression:** Filed documents in state yield the recorded decision.
- **Negative regression:** Forged `cashFlowProjectionFiled: true` outside `whatIf` is ignored and echoed.
### OL-02 — Medium — Reputation terms multiplier not wired into lending

- **Finding:** `reputation.ts#reputationTermsMultiplier:112-114` has live callers in `buyer-standing.ts`, `elevator.ts`, `consultation.ts`, `input-market.ts` but none in `credit.ts#creditRateBps:677-686` or `finance/lending-night.ts#interestAccrualNight:78-84`. Defaults are remembered via `applyCreditRatingEvent` and `recordLoanDefaultConsequences`, but lender standing does not widen the rate. **source-verified.**
- **Fix (exact symbols):** Read `getReputationScore(state, LENDER_REPUTATION_KEY)` and apply `reputationTermsMultiplier` to the line rate in `interestAccrualNight`, or document the multiplier as buyer-side only.
- **Positive regression:** A lender default raises the next draw's rate.
- **Negative regression:** Neutral standing keeps prime + published rating spread.
### OL-03 — Medium — Fractional draw classified as harness fault

- **Finding:** `finance.ts#borrowOperatingLine:234-237` accepts any `amountCents > 0`; `tools/registry/finance.ts:270` uses `numberArg` with no integer check; `ledger.ts#validateEntries:411-415` requires positive safe integers, so a fractional draw throws `TypeError`, mapped by `tool-codes.ts#classifyToolError` to `HARNESS_ERROR`. **source-verified.**
- **Fix (exact symbols):** Validate `Number.isSafeInteger(amountCents)` in the tool and engine and throw `ToolInputError` → `VALIDATION_ERROR`.
- **Positive regression:** An integer draw posts one balanced pair.
- **Negative regression:** A fractional draw returns `VALIDATION_ERROR` with unchanged cash/debt.
### OL-04 — Medium — Credit disbursement can fall outside the scored horizon

- **Finding:** `tools/registry/finance-credit.ts:379-382` schedules disbursement at `current day + decision.lagDays` (up to 60 days, `credit.ts`) with no day-365 guard, unlike machinery's `LEAD_TIME_EXCEEDS_HORIZON` (`registry/machinery.ts:1019`). A late request can charge a guarantee fee now and schedule cash after the season. **source-verified.**
- **Fix (exact symbols):** Add a horizon check in `request_credit` returning a `LEAD_TIME_EXCEEDS_HORIZON`-style code with `disbursementDay`/`enablingTool`.
- **Positive regression:** An early request disburses within the year.
- **Negative regression:** A day-360 request is refused with no fee posting.
### OL-05 — Medium — Entity economics not evidenced

- **Finding:** No seed-1 operating-line driver or published net-interest figure; `README.md:3-5` limits the scripted artifact to reproducibility evidence. **source-verified / committed-artifact.**
- **Fix (exact symbols):** Add a driver/lens in `runner/lifecycle-drivers.ts` / `runner/scenario-library.ts` publishing recomputed interest cost and two-year standing continuity.
- **Positive regression:** Recomputed cost matches the ledger and standing persists.
- **Negative regression:** A caller rate cannot alter it.

## Now-fixed / resolved items (verified against current source)

No stale finding in this pack was verified as fixed in current source: OL-01 through OL-05 remain open (see findings-and-fixes.md).

## Verified present (no finding)

`DEFAULT_PRIME_PCT = 8.0` (`credit.ts:686`), `EMERGENCY_MICRO_LOAN_CAP_CENTS = 500,000` (`:78`), `creditDecision` eligibility (`:215-273`), nightly rate/accrual/rollover (`finance/lending-night.ts:64-189`), covenant day 306 and thresholds and lien gate (`lender.ts:66-88,661-691,795+`), default memory (`credit.ts:490-500`), balanced ledger (`ledger.ts:141-168`), `computeNav` liabilities and invariant hub — all **source-verified**.
