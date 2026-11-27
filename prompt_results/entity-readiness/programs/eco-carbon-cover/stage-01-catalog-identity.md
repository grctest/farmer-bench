# Stage 1 — Catalog identity (`eco-carbon-cover`)

Verdict: **fully functional**. Evidence class: **source-verified**.

## Evidence matrix

| Gate | Evidence | Source symbol |
|---|---|---|
| Catalog row | id `eco-carbon-cover`, kind carbon, practice cover_crop, eligible crops corn/soybean/winter_wheat, 5-year term, 10-year permanence, 350¢/acre fee, 1,800¢/credit price | `catalog/data/ecosystem-markets/programs.json:3–18` |
| Practice gate | `ecosystemPracticeEligible(program, cropId, practice)` requires exact practice and eligible crop | `engine/ecosystem-markets.ts#ecosystemPracticeEligible:89–100` |
| Caller proof | Enrollment handler looks the program up by `programId` in the catalog; an unknown id returns `UNKNOWN_PROGRAM` | `tools/registry/programs.ts:792–799` |
| Noise/uncertainty | `ecosystemCreditUnits` applies published measurement uncertainty | `ecosystem-markets.ts:111–131` |
| Discovery | Catalog programs are provider-visible through invocation context | source-verified |

## Complete trace

- **Public tool/action**: `enroll_ecosystem_market_season { programId, fieldId, cropId, practice, acres, loggedActions, measurementUncertaintyPct?, recordId? }`.
- **Registration**: `programsToolEntries` order 24.4, domain `programs`, phase `M/A/E` (`tools/registry/programs.ts:774–904`). Prompt's `advancedSystemsToolEntries` citation is stale (EC-04).
- **Handler**: catalog lookup, eligibility via `ecosystemFieldPracticeEligible`, then record creation.
- **Engine mutation**: none at identity stage.
- **Scheduler/Night**: not applicable.
- **Persisted state/invariants**: no state change until enrollment.
- **Observation/alert**: `get_programs` and ecosystem status tools disclose enrolled records.
- **Ledger/NAV**: no bookkeeping at identity.
- **Evidence limitation**: no dispatcher probe; catalog data is a dated committed-artifact read directly.

All applicable gates pass.
