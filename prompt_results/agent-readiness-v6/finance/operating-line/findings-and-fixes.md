# Findings and fixes — `operating line` (current-source re-run, 2026-11-28)

Ranking: **Critical** = core-loop blocker / corruption / crash / money mint; **High** = advertised capability dead or exploitable; **Medium** = partial mechanic, hidden state, friction; **Low** = localized drift.

All statuses re-derived from current `src/`. Open counts: Critical 0 · High 0 · Medium 2 · Low 0. Three prior findings no longer reproduce and are removed from the active list.

## Open findings

### OL-02 — Medium — Reputation terms multiplier not wired into lending rate
- **Finding:** `engine/reputation.ts#reputationTermsMultiplier:112-114` has live callers in `buyer-standing.ts`, `elevator.ts:1193`, `consultation.ts:524`, `input-market.ts` but none in `engine/credit.ts#creditRateBps:677-683` (which takes only `product`, `rating`, `primePct`) or `engine/finance/lending-night.ts#interestAccrualNight:78-84` (prime + rating spread + step-up + package spread only). Defaults are remembered via `applyCreditRatingEvent`/`recordLoanDefaultConsequences` (`credit.ts:490-500`), but lender standing never widens the draw rate, so the advertised "standing changes terms" is only buyer-side. **source-verified.**
- **Fix (exact symbols):** In `finance/lending-night.ts#interestAccrualNight`, read `getReputationScore(state, COUNTERPARTY.lender)` (or the persisted lender key) and multiply the spread by `reputationTermsMultiplier`; keep a neutral-score no-op for baseline hashes. Alternatively document the multiplier as buyer-side only in `lat.md/finance.md` and the `get_credit_status` description.
- **Positive regression:** A recorded lender default raises the next night's draw rate while other terms are unchanged.
- **Negative regression:** Neutral standing keeps exactly `DEFAULT_PRIME_PCT + published rating spread + step-up + package spread`.

### OL-05 — Medium — Entity economics not evidenced
- **Finding:** No seed-1 operating-line driver or published net-interest figure exists. `README.md:3-5` explicitly limits `docs/reference/scripted-year-baseline.json` to reproducibility evidence. A source-only audit cannot establish instrument economics. **source-verified / committed-artifact.**
- **Fix (exact symbols):** Add an entity lens in `runner/lifecycle-drivers.ts` / `runner/scenario-library.ts` publishing recomputed operating-line interest cost and two-year standing continuity; register it in `docs/reference/scripted-year-baseline.json` with the `reference:check` hash flow.
- **Positive regression:** Recomputed interest cost matches the ledger and two-year standing persists.
- **Negative regression:** A caller-supplied rate or override cannot alter the published cost.

## Now-fixed / resolved items (no longer reproduce against current source)

- **OL-01 (was Medium) — RESOLVED — caller-forged filing flags in `get_credit_status`.** `tools/registry/finance.ts:969` builds `ignoredArgs`; the `else` branch at `:1008-1022` appends every override key (`rating`, `product`, `amountCents`, `amount`, `cashFlowProjectionFiled`, `farmPlanFiled`, `downPaymentPct`, `newStorage`, `promotionalRateOffered`) when `whatIf` is false, and `:1051` echoes it in `data`. The displayed decision is state-derived outside `whatIf`. **source-verified — fixed.**
- **OL-03 (was Medium) — RESOLVED — fractional draw classified as harness fault.** `engine/finance.ts#borrowOperatingLine:238-240` now throws `ToolInputError('borrow amount must be a positive safe integer')`; `tools/registry/finance.ts:271-277` returns `VALIDATION_ERROR` before calling the engine. No `TypeError` reaches `validateEntries` (`ledger.ts:416`). **source-verified — fixed.**
- **OL-04 (was Medium) — RESOLVED — disbursement outside scored horizon.** `tools/registry/finance-credit.ts:308-325` computes `disbursementAbsolute` and returns `LEAD_TIME_EXCEEDS_HORIZON` with `disbursementYearIndex`/`disbursementDay`/`enablingTool` before the guarantee fee is posted at `:365-396`. **source-verified — fixed.**

## Verified present (no finding)

`DEFAULT_PRIME_PCT = 8.0` (`credit.ts:686`), `EMERGENCY_MICRO_LOAN_CAP_CENTS = 500_000` (`:78`), `creditDecision` eligibility (`:215-273`), nightly rate/accrual/rollover (`finance/lending-night.ts:64-102`), covenant day 306 and thresholds and lien gate (`lender.ts`), default memory (`credit.ts:490-500`), balanced ledger (`ledger.ts`), `computeNav` liabilities, `assertStateInvariants` — all **source-verified**.
