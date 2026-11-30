# Stage 3 — Enrollment (`eco-biodiversity`)

**Bottom line: PARTIAL (EB-02, EB-05).**

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | PASS | `enroll_ecosystem_market_season` (`programs.ts:773-903`), `enroll_ecosystem_market` (`advanced-systems.ts:1538-1663`). |
| Reachable | PASS | Requires catalog row, real field, positive acres and 400¢/acre cash (`programs.ts:793-858`). |
| Executed | PARTIAL | Record appended and fee posted (`:860-893`); no dedupe (EB-02). |
| Effective | PARTIAL | Season option sets `contractYears = 1` but catalog `permanence_years` stays 5 (`ecosystem-markets.ts:54-61,169`), so an in-season cancellation can debit 2× a settled credit (EB-05). |
| Observable | PASS | `record`, `feeCents`, `contractYears` returned. |
| Settled | PARTIAL | Fee posts per call; duplicates double-charge (EB-02). |
| Repeatable | FAIL for dedupe | No `ALREADY_ENROLLED` path. |

**Fix and regressions** for EB-02/EB-05 are in `findings-and-fixes.md`. Runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **enrollment**, the current source is partially functional: `engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState/#ecosystemEvidenceValid/#ecosystemCreditsNavCents`, `engine/certifications.ts#certificationLowDriftTicketRecorded`, `tools/registry/advanced-systems.ts`, `engine/scoring.ts#computeNav`. The open item on this stage is EB-01 (No acre-year stacking gate for ecosystem credits) EB-02 (No one-enrollment-per-field/season dedupe) EB-03 (`remote_sensing` is an uncertainty default, not an evidence source) EB-05 (Season term keeps catalog 5-year permanence). No runtime provider or full test suite was run.
