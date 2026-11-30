# Findings and fixes — Term loan (renewed analysis, 2026-11-30 current-source trace)

Ranking: **Critical** = core-loop blocker / corruption / crash / money mint; **High** = advertised capability dead, materially misleading or exploitable; **Medium** = partial mechanic, hidden state or material friction; **Low** = localized schema/document/helper drift.

Verdict: **Partially functional**. Technical support: Standing multiplier reaches both issuance and nightly accrual; underwriting/covenant/lien/default mechanics live. Economic result: No seed-1 term-loan interest evidence; refinancing can capitalise a compounding fee.

**Renewal trace.** All statuses re-derived from current `src/farmbench` by direct symbol reads; prior dated reports are **committed-artifact** leads only. No live model provider, full test suite or `bun test` was run, so no claim here is **runtime-probed**. A helper, constant, notice or state field with no live caller is not an implemented loop.

**Current symbols verified in this renewal:** `src/farmbench/engine/credit.ts#lenderStandingTermFactor`, `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/finance.ts#issueTermLoan`, `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight`, `src/farmbench/engine/credit.ts#creditDecision`.

## Open findings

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


## Resolved since the prior audit

- **TL-01 (was Medium) — RESOLVED — caller-forged filing flags.** `tools/registry/finance.ts:969,1008-1022,1051` gates all override keys inside `whatIf` and echoes `ignoredArgs` otherwise. **source-verified — fixed.**
- **TL-03 (was Medium) — RESOLVED — fractional amount misclassified as harness fault.** `finance.ts#borrowOperatingLine:238-240` throws `ToolInputError`; `tools/registry/finance.ts:271-277` returns `VALIDATION_ERROR`. The shared surface is now safe for both instruments. **source-verified — fixed.**
- **TL-04 (was Medium) — RESOLVED — disbursement beyond scored year.** `finance-credit.ts:308-325` returns `LEAD_TIME_EXCEEDS_HORIZON` before the guarantee fee posts at `:365-396`. **source-verified — fixed.**


- **Resolved:** TL-02 — `credit.ts#lenderStandingTermFactor` is applied at `finance.ts#issueTermLoan` and `finance/lending-night.ts#interestAccrualNight`. Evidence: **source-verified**.
- **TL-02 — RESOLVED since the prior audit:** closed by current source symbols `src/farmbench/engine/credit.ts#lenderStandingTermFactor`, `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/finance.ts#issueTermLoan`; the prior open claim no longer reproduces. Evidence: **source-verified**.

## Verified present (no finding)

`issueTermLoan` terms validation and balanced posting (`finance.ts`), `creditDecision` underwriting (`credit.ts:215-273`), nightly accrual/service/rollover (`finance/lending-night.ts:64-102`), covenant constants and lien gate (`lender.ts`), default memory (`credit.ts:490-500`), balanced ledger (`ledger.ts`), `computeNav` liabilities and invariants — all **source-verified**.

## Renewal (current source, 2026-11-30)

Renewed on 2026-11-30 against current source. Verdict: **Partially functional**. Core gap: TL-05 economics not evidenced; TL-06 refinancing bypasses the duplicate-id guard. Open and resolved counts are stated in `README.md`; no source, test, catalog, configuration, prompt, golden artifact or `lat.md/` file was modified during this renewal.
