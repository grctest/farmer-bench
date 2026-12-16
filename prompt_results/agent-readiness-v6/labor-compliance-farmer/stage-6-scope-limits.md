# Stage 6 — Scope limits

**Verdict: fully functional.** The full-working-age assumption removes child-labour duties without hiding the minimum-wage or guest-worker obligations, and no public argument can invent an age exemption.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | filing enum is `LABOUR_FILING_IDS` (minimum_wage_report, guest_worker_plan, pesticide_applicator_filing) | source-verified |
| Reachable | pass | no age argument on `file_labour_compliance`, `buy_ppe` or `pay_payroll` | source-verified |
| Executed | pass | unknown ids fall through `isLabourFilingId` to `VALIDATION_ERROR` | source-verified |
| Effective | pass | the minimum-wage and guest-worker requirements remain in `LABOUR_FILING_REQUIREMENTS` and in the Night sweep | source-verified |
| Observable | pass | tool description states the assumption; status lists all three requirements | source-verified |
| Settled | pass | nothing to settle for absent child-labour rules | source-verified |

## Trace

- Tool/schema: `file_labour_compliance` (`compliance.ts:921-930`), `buy_ppe` (`compliance.ts:958-965`), `pay_payroll` (`labor-payroll.ts:25-50`).
- Registration/availability: single entries, provider-visible.
- Handler: `isLabourFilingId`, `fileLabourFiling`, `buyPPE`.
- Engine mutation: none for age.
- Scheduler/Night: `advanceLabourComplianceNight` loops all three requirements regardless of age.
- Persisted state: no age field exists.
- Observation: description and status.
- Ledger/NAV: n/a.

## Notes

No caller-controlled age, exemption or minor flag exists in the schema or engine, so the assumption cannot be forged. The pesticide applicator filing remains an obligation even though it is not one of the two named in the prompt stage, which is a superset, not a gap.
