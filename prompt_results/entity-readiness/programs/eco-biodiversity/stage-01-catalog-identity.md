# Stage 1 — Catalog identity (`eco-biodiversity`)

**Bottom line: PASS (source-verified).**

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | PASS | One row `eco-biodiversity` in `catalog/data/ecosystem-markets/programs.json`; five ecosystem tools are unique registry entries. |
| Reachable | PASS | Catalog lookup by `programId` gates both enrollment tools (`advanced-systems.ts:1550-1554`, `programs.ts:793-799`). |
| Executed | PASS | `ecosystemPracticeEligible` (`ecosystem-markets.ts:89-100`) requires exact `habitat_strip` and a crop in corn/soybean/pumpkin/alfalfa; `ecosystemEnrollmentRecord` throws otherwise (`:137-141`). |
| Effective | PASS | Row supplies 400¢/acre fee, 5-year contract/permanence, 2,200¢/credit, `habitat-acre-year`, `remote_sensing`/`third_party`. |
| Observable | PASS | Enrollment response echoes `record`, `feeCents`, `contractYears`. |
| Settled | PASS | Fee posted to `professional_fees`/`cash` at enrollment. |
| Repeatable | NOT PROBED | — |

**Caller-label rejection.** A request naming `nutrient_management` or `cover_crop` against this program id is thrown at `ecosystem-markets.ts:137-141` and surfaced as `VALIDATION_ERROR`; a non-listed crop is rejected by the same predicate. The catalog row is the authority.

Runtime **not re-probed**; `provenance: estimate/low` makes the price a published estimate.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **catalog identity**, the current source is fully functional at the source-wiring level: `engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState/#ecosystemEvidenceValid/#ecosystemCreditsNavCents`, `engine/certifications.ts#certificationLowDriftTicketRecorded`, `tools/registry/advanced-systems.ts`, `engine/scoring.ts#computeNav`. The entity-level caveat (EB-01 (No acre-year stacking gate for ecosystem credits) EB-02 (No one-enrollment-per-field/season dedupe) EB-03 (`remote_sensing` is an uncertainty default, not an evidence source) EB-05 (Season term keeps catalog 5-year permanence)) is covered in `findings-and-fixes.md` and does not change this stage's wiring. No runtime provider or full test suite was run.
