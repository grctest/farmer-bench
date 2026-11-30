# Stage 3 — Enrollment (`eco-water-quality`)

**Bottom line: PARTIAL (EW-02, EW-04).**

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | PASS | `enroll_ecosystem_market_season` (`programs.ts:773-903`) accepts `programId`, `fieldId`, `cropId`, `practice`, `acres`, optional `recordId`; full-term variant at `advanced-systems.ts:1538-1663`. |
| Reachable | PASS | Needs a real field, catalog row, positive acres and cash for the 250¢/acre fee (`programs.ts:810-821,849-858`). |
| Executed | PARTIAL | Record appended to `state.ecosystemMarkets.records` and fee posted to `professional_fees`/`cash` (`:860-893`); no dedupe (EW-02). |
| Effective | PARTIAL | One record per call; season variant sets `contractYears = 1` (`ecosystem-markets.ts:287-294`) while `permanenceYears` stays 3 (EW-04). |
| Observable | PASS | `record`, `feeCents` and `contractYears` returned (`:894-901`). |
| Settled | PARTIAL | Fee posts once per call; duplicate calls double-charge (EW-02). |
| Repeatable | FAIL for dedupe | No `ALREADY_ENROLLED` path for ecosystem records. |

**Fix and regressions** for EW-02/EW-04 in `findings-and-fixes.md`. Runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **enrollment**, the current source is partially functional: `engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState/#ecosystemEvidenceValid/#ecosystemCreditsNavCents`, `engine/certifications.ts#certificationHabitatWorkRecorded`, `tools/registry/advanced-systems.ts`, `engine/scoring.ts#computeNav`. The open item on this stage is EW-01 (No acre-year stacking gate for ecosystem credits) EW-02 (No one-enrollment-per-field/season dedupe) EW-03 (`soil_test` measurement is not backed by a soil-test record) EW-04 (Season term keeps catalog 3-year permanence). No runtime provider or full test suite was run.
