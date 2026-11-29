# Findings and fixes — `term loan` (current-source re-run, 2026-11-28)

Ranking: **Critical** = core-loop blocker / corruption / crash / money mint; **High** = advertised capability dead or exploitable; **Medium** = partial mechanic, hidden state, friction; **Low** = localized drift.

All statuses re-derived from current `src/`. Open counts: Critical 0 · High 0 · Medium 2 · Low 1. Three prior findings no longer reproduce.

## Open findings

### TL-02 — Medium — Reputation terms multiplier not wired to term pricing
- **Finding:** `engine/reputation.ts#reputationTermsMultiplier:112-114` is never called by `engine/credit.ts#creditRateBps:677-683` (product/rating/prime only) or `engine/finance/lending-night.ts#interestAccrualNight:78-84`. Defaults are remembered (`credit.ts:490-500`, `applyCreditRatingEvent`/`recordLoanDefaultConsequences`) but a defaulted borrower's next term is not re-priced from standing. **source-verified.**
- **Fix (exact symbols):** In `finance/lending-night.ts#interestAccrualNight` (and term-issuance pricing in `finance.ts#issueTermLoan`), read the persisted lender/borrower reputation score and apply `reputationTermsMultiplier`; keep a neutral-score no-op. Otherwise document the multiplier as buyer-side only in `lat.md/finance.md`.
- **Positive regression:** A recorded default raises the next term loan's rate from persisted standing.
- **Negative regression:** Neutral standing keeps the published prime + rating spread unchanged.

### TL-05 — Medium — Entity economics not evidenced
- **Finding:** No seed-1 term-loan driver or published interest figure; `README.md:3-5` limits the scripted artifact to reproducibility evidence. **source-verified / committed-artifact.**
- **Fix (exact symbols):** Add a term-loan lens in `runner/lifecycle-drivers.ts` / `runner/scenario-library.ts` publishing recomputed interest cost and two-year standing continuity, with `reference:check` hash coverage.
- **Positive regression:** Recomputed interest matches the ledger and standing persists across year boundary.
- **Negative regression:** A caller-supplied rate cannot alter the published figure.

### TL-06 — Low — Refinance bypasses duplicate guard and capitalises a compounding fee
- **Finding:** `tools/registry/finance.ts#refinance_loan:456-537` builds `replacementId = loan.id + "-refi"` and mutates `state.finance.termLoans` directly instead of routing through `finance.ts#issueTermLoan` (which validates terms and guards duplicate ids). The fee (`REFINANCE_FEE_PCT`, 1%) is capitalised into the replacement balance with an interest/term_loan ledger pair (`:512-528`), no cash leg. A refinanced loan can be refinanced again (`id-refi-refi`) with a further capitalised fee. The tool description discloses the capitalisation, so no immediate mint occurs. **source-verified.**
- **Fix (exact symbols):** Route replacements through a shared validated helper keyed by a persisted sequence (cf. `finance-credit.ts:348-357`), reject reuse of an existing id, and disclose cumulative capitalised fees in the status payload. Add a `refinance_loan` negative regression that refuses a second refinance of the same id.
- **Positive regression:** One refinance replaces exactly one loan with a unique id, one published fee and a balanced ledger pair.
- **Negative regression:** Re-refinancing the replacement is refused with a specific code and no fee capitalisation.

## Now-fixed / resolved items (no longer reproduce against current source)

- **TL-01 (was Medium) — RESOLVED — caller-forged filing flags.** `tools/registry/finance.ts:969,1008-1022,1051` gates all override keys inside `whatIf` and echoes `ignoredArgs` otherwise. **source-verified — fixed.**
- **TL-03 (was Medium) — RESOLVED — fractional amount misclassified as harness fault.** `finance.ts#borrowOperatingLine:238-240` throws `ToolInputError`; `tools/registry/finance.ts:271-277` returns `VALIDATION_ERROR`. The shared surface is now safe for both instruments. **source-verified — fixed.**
- **TL-04 (was Medium) — RESOLVED — disbursement beyond scored year.** `finance-credit.ts:308-325` returns `LEAD_TIME_EXCEEDS_HORIZON` before the guarantee fee posts at `:365-396`. **source-verified — fixed.**

## Verified present (no finding)

`issueTermLoan` terms validation and balanced posting (`finance.ts`), `creditDecision` underwriting (`credit.ts:215-273`), nightly accrual/service/rollover (`finance/lending-night.ts:64-102`), covenant constants and lien gate (`lender.ts`), default memory (`credit.ts:490-500`), balanced ledger (`ledger.ts`), `computeNav` liabilities and invariants — all **source-verified**.
