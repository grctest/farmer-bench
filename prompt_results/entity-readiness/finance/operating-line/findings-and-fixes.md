# Findings and fixes — Operating line (renewed analysis, 2026-11-30 current-source trace)

Ranking: **Critical** = core-loop blocker / corruption / crash / money mint; **High** = advertised capability dead, materially misleading or exploitable; **Medium** = partial mechanic, hidden state or material friction; **Low** = localized schema/document/helper drift.

Verdict: **Partially functional**. Technical support: Standing-weighted pricing is now live in both issuance and nightly accrual; caller flags gated under `whatIf`. Economic result: No seed-1 operating-line interest evidence; refinancing can bypass the duplicate-id guard.

**Renewal trace.** All statuses re-derived from current `src/farmbench` by direct symbol reads; prior dated reports are **committed-artifact** leads only. No live model provider, full test suite or `bun test` was run, so no claim here is **runtime-probed**. A helper, constant, notice or state field with no live caller is not an implemented loop.

**Current symbols verified in this renewal:** `src/farmbench/engine/credit.ts#lenderStandingTermFactor`, `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight`, `src/farmbench/engine/finance.ts#issueTermLoan`.

## Open findings

### OL-05 — Medium — Entity economics not evidenced
- **Finding:** No seed-1 operating-line driver or published net-interest figure exists. `README.md:3-5` explicitly limits `docs/reference/scripted-year-baseline.json` to reproducibility evidence. A source-only audit cannot establish instrument economics. **source-verified / committed-artifact.**
- **Fix (exact symbols):** Add an entity lens in `runner/lifecycle-drivers.ts` / `runner/scenario-library.ts` publishing recomputed operating-line interest cost and two-year standing continuity; register it in `docs/reference/scripted-year-baseline.json` with the `reference:check` hash flow.
- **Positive regression:** Recomputed interest cost matches the ledger and two-year standing persists.
- **Negative regression:** A caller-supplied rate or override cannot alter the published cost.


## Resolved since the prior audit

- **OL-01 (was Medium) — RESOLVED — caller-forged filing flags in `get_credit_status`.** `tools/registry/finance.ts:969` builds `ignoredArgs`; the `else` branch at `:1008-1022` appends every override key (`rating`, `product`, `amountCents`, `amount`, `cashFlowProjectionFiled`, `farmPlanFiled`, `downPaymentPct`, `newStorage`, `promotionalRateOffered`) when `whatIf` is false, and `:1051` echoes it in `data`. The displayed decision is state-derived outside `whatIf`. **source-verified — fixed.**
- **OL-03 (was Medium) — RESOLVED — fractional draw classified as harness fault.** `engine/finance.ts#borrowOperatingLine:238-240` now throws `ToolInputError('borrow amount must be a positive safe integer')`; `tools/registry/finance.ts:271-277` returns `VALIDATION_ERROR` before calling the engine. No `TypeError` reaches `validateEntries` (`ledger.ts:416`). **source-verified — fixed.**
- **OL-04 (was Medium) — RESOLVED — disbursement outside scored horizon.** `tools/registry/finance-credit.ts:308-325` computes `disbursementAbsolute` and returns `LEAD_TIME_EXCEEDS_HORIZON` with `disbursementYearIndex`/`disbursementDay`/`enablingTool` before the guarantee fee is posted at `:365-396`. **source-verified — fixed.**


- **Resolved:** OL-02 — `credit.ts#lenderStandingTermFactor` is applied at `finance/lending-night.ts#interestAccrualNight` and `finance.ts#issueTermLoan`. Evidence: **source-verified**.
- **Resolved:** OL-01 caller flags gated under `whatIf` and echoed in `ignoredArgs`; OL-03 fractional draw returns `VALIDATION_ERROR`; OL-04 horizon guard posts no guarantee fee. Evidence: **source-verified**.
- **OL-02 — RESOLVED since the prior audit:** closed by current source symbols `src/farmbench/engine/credit.ts#lenderStandingTermFactor`, `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight`; the prior open claim no longer reproduces. Evidence: **source-verified**.

## Verified present (no finding)

`DEFAULT_PRIME_PCT = 8.0` (`credit.ts:686`), `EMERGENCY_MICRO_LOAN_CAP_CENTS = 500_000` (`:78`), `creditDecision` eligibility (`:215-273`), nightly rate/accrual/rollover (`finance/lending-night.ts:64-102`), covenant day 306 and thresholds and lien gate (`lender.ts`), default memory (`credit.ts:490-500`), balanced ledger (`ledger.ts`), `computeNav` liabilities, `assertStateInvariants` — all **source-verified**.

## Renewal (current source, 2026-11-30)

Renewed on 2026-11-30 against current source. Verdict: **Partially functional**. Core gap: OL-05 economics not evidenced; TL-06 refinancing bypasses the duplicate-id guard. Open and resolved counts are stated in `README.md`; no source, test, catalog, configuration, prompt, golden artifact or `lat.md/` file was modified during this renewal.
