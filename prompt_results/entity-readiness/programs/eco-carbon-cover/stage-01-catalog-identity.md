# Stage 1 — Catalog identity (`eco-carbon-cover`)

**Bottom line: PASS (source-verified).**

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | PASS | One catalog row `eco-carbon-cover` (`catalog/data/ecosystem-markets/programs.json`); tools `enroll_ecosystem_market` (`advanced-systems.ts:1538`), `enroll_ecosystem_market_season` (`programs.ts:773`), `verify_ecosystem_credits` (`advanced-systems.ts:1667`), `settle_ecosystem_credits` (`:1749`), `cancel_ecosystem_enrollment` (`programs.ts:905`) are unique registry entries. |
| Reachable | PASS | All are non-placeholder, phase `'*'` or `M/A/E`; catalog lookup by `programId` gates enrollment (`advanced-systems.ts:1550-1554`, `programs.ts:793-799`). |
| Executed | PASS | `ecosystemPracticeEligible` (`ecosystem-markets.ts:89-100`) compares the row's `practice === 'cover_crop'` and `eligible_crop_ids`; `ecosystemEnrollmentRecord` throws on mismatch (`:137-141`). |
| Effective | PASS | Row terms flow into record: `registryFeeCents`, `contractYears`, `permanenceYears`, `creditUnit` (`ecosystem-markets.ts:145-170`); short-term variant at `:287-294` (residual EC-03). |
| Observable | PASS | Enrollment response echoes `record` and `feeCents`; `get_programs`/observability expose ecosystem state (`scoring.ts:154` NAV bucket). |
| Settled | PASS | See stages 4–5. |
| Repeatable | NOT PROBED | — |

**Catalog values (source-verified).** 350¢/acre fee, 5-year catalog contract, 10-year permanence, 1,800¢/credit, `tCO2e`, `model`/`third_party`, `provenance: estimate/low`. A caller label cannot substitute for the row because enrollment resolves `program` from `context.catalog.ecosystemMarkets.programs` by id.

Runtime **not re-probed**; the `estimate/low` provenance means the credit price is a published estimate, not calibrated local data.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **catalog identity**, the current source is fully functional at the source-wiring level: `engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState/#ecosystemEvidenceValid/#ecosystemCreditsNavCents`, `engine/certifications.ts#certificationHabitatWorkRecorded`, `tools/registry/advanced-systems.ts`, `engine/scoring.ts#computeNav`. The entity-level caveat (EC-01 (No one-enrollment-per-field/season dedupe) EC-02 (No cross-program acre-year stacking gate) EC-03 (Short-term term keeps catalog 10-year permanence)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
