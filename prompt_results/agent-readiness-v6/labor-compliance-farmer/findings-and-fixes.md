# Findings and fixes - labour-compliance farmer

All findings **source-verified**; no runtime probe. Re-audit guard in `README.md`.

## New findings

### LC-1 - High - unfiled filings never accrue toward their published cap

`advanceLabourComplianceNight` (`src/farmbench/engine/labour-compliance.ts`) charges `compliancePenaltyCents(day - dueDay, daily, cap)` on the first Night after the due day and then writes `labour_filing_unfiled:<year>:<id>`, which blocks any later charge. Without the labour-compliance seam, `payrollPenaltyNight` (`src/farmbench/engine/finance/payroll-night.ts`) charges only `labourFollowUpPenaltyCents` (2 days) once. A never-filed obligation therefore costs 1,500/2,000/2,000 cents (or 3,000/4,000/4,000), not the 45,000/50,000/60,000 cap that `get_labour_compliance_status.liabilityPreviews` advertises.

- Fix: accrue incrementally against `compliancePenaltyCents` each Night with a persisted high-water mark (the `payrollPenaltyAssessedCents` pattern), or charge the capped liability once when the obligation is marked unfiled.
- Positive regression: an unfiled minimum-wage report settles 45,000 cents total by the cap, regardless of whether the agent ever files.
- Negative regression: an on-time filing pays 0.

### LC-2 - Medium - the Night charge is not credited at filing and depends on an unrelated seam

If `payrollPenaltyNight` posted the follow-up (no labour seam yet), `fileLabourFiling` reads `obligations` (empty) as `priorChargedCents = 0` and posts the full late penalty, so both charges stand and `annualLiabilityCents` understates what was paid. With the seam present, the labour pass charges first and payroll skips.

- Fix: have `payrollPenaltyNight` write a `LabourObligationRecord` (or the filing handler read the marker's charged amount) so `priorChargedCents` includes it.
- Positive regression: after a payroll-night follow-up charge, filing late posts only `cap - followUp`.
- Negative regression: a fresh year with no prior charge posts the full amount.

### LC-3 - Low - `pay_payroll` writes cash from a field

`labor-payroll.ts` returns `cashCents: state.finance.cashCents - totalCents` after posting the ledger, instead of `accountBalanceCents(ledger, 'cash')`.

- Fix: derive cash from the posted journal.
- Positive regression: a skewed `finance.cashCents` is corrected from the ledger.
- Negative regression: a normal call yields the same cash.

### LC-4 - Low - no rejection detail on `buy_ppe` failures

The tool returns `data: {}` for every engine rejection (`VALIDATION_ERROR`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`), so the agent cannot tell which guard fired from the payload (the code is still on the result).

- Fix: echo `ppeId`, `quantity`, the cap and required cents; name `borrow_operating_line` on insufficient funds.
- Positive regression: an unaffordable purchase returns `requiredCents` and an enabling tool.
- Negative regression: a successful purchase is unchanged.

### LC-5 - Low - PPE lines do not compose

`ppeHazardFactor` scales only the strongest line by its coverage; a second line with a weaker factor has no effect while the strongest covers the crew, and quantity above headcount has no effect.

- Fix: multiply bounded per-line factors by their own coverage, or document the single-line policy on the status payload.
- Positive regression: gloves plus goggles yields a lower factor than goggles alone.
- Negative regression: one line behaves exactly as today.

## Severity summary

| Severity | Count | Ids |
| --- | --- | --- |
| Critical | 0 | - |
| High | 1 | LC-1 |
| Medium | 1 | LC-2 |
| Low | 3 | LC-3, LC-4, LC-5 |
