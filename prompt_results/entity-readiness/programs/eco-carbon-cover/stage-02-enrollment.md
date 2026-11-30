# Stage 2 — Enrollment (`eco-carbon-cover`)

**Bottom line: PARTIAL (EC-01, EC-03).**

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | PASS | `enroll_ecosystem_market_season` schema includes `recordId` and `measurementUncertaintyPct` (`programs.ts:782-789`); full-term tool validates field/acres/practice (`advanced-systems.ts:1547-1571`). |
| Reachable | PASS | Requires an existing field and a catalog row; `ecosystemFieldPracticeEligible` checks field existence, `acres <= field.acres` and filed `plant`/`spray`/`harvest` actions (`ecosystem-markets.ts:211-244`). |
| Executed | PARTIAL | Record persisted into `state.ecosystemMarkets.records` and fee posted to `professional_fees`/`cash` (`programs.ts:860-893`; `advanced-systems.ts:1622-1655`). No dedupe (EC-01). |
| Effective | PARTIAL | One record per call with `contractYears = 1` for the season tool (`ecosystem-markets.ts:287-294`), but `permanenceYears` stays 10 (EC-03). |
| Observable | PASS | Response carries `record`, `feeCents`, `contractYears` (`programs.ts:894-901`); `pendingEvidence` reasons disclosed by the full-term tool (`advanced-systems.ts:1657-1661`). |
| Settled | PASS | Fee debits cash once per enrollment; duplicate enrollment would debit twice (EC-01). |
| Repeatable | FAIL for dedupe | `ALREADY_ENROLLED` does not exist for ecosystem records; a second call with the same field/year succeeds. |

**Fix and regressions** for EC-01 and EC-03 are in `findings-and-fixes.md`. Runtime **not re-probed**; cash and record effects are source-derived.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **enrollment**, the current source is partially functional: `engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState/#ecosystemEvidenceValid/#ecosystemCreditsNavCents`, `engine/certifications.ts#certificationHabitatWorkRecorded`, `tools/registry/advanced-systems.ts`, `engine/scoring.ts#computeNav`. The open item on this stage is EC-01 (No one-enrollment-per-field/season dedupe) EC-02 (No cross-program acre-year stacking gate) EC-03 (Short-term term keeps catalog 10-year permanence). No runtime provider or full test suite was run.
