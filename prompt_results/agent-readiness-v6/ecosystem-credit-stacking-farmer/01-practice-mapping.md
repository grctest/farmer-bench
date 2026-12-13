# Stage 1 - Practice mapping

Do all three credit programs load, and does `ecosystemPracticeEligible` map each to a
distinct practice so one action cannot claim three credits?

**Stage verdict: fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Evidence | Class | Status |
|---|---|---|---|
| Catalog | three programs: `eco-carbon-cover` (`cover_crop`), `eco-water-quality` (`nutrient_management`), `eco-biodiversity` (`habitat_strip`) (`src/farmbench/catalog/data/ecosystem-markets/programs.json`) | source-verified | pass |
| Loader | `loadEcosystemMarketCatalog` / `parseEcosystemMarketCatalog` validate with Ajv and reject duplicate ids (`src/farmbench/catalog/ecosystem-markets.ts`) | source-verified | pass |
| Distinct practice | each program's `practice` is distinct, and `ecosystemPracticeEligible(program, cropId, practice)` requires both the exact practice and a crop in `eligible_crop_ids` (`ecosystem-markets.ts:107`) | source-verified | pass |
| Required actions | `ECOSYSTEM_PRACTICE_REQUIRED_ACTIONS` is `cover_crop: ['plant']`, `nutrient_management: ['fertilize']`, `habitat_strip: ['plant', 'terminate']` (`catalog/ecosystem-markets.ts`) | source-verified | pass |
| Evidence check | `evaluatePracticeEvidence` requires every required action on the same field, so a habitat claim needs both plant and terminate (`verification.ts:604`) | source-verified | pass |
| Stacking | `ecosystemStackingConflict` rejects a second active record on the same field and start year at verification (`ecosystem-markets.ts:288`, used at `:436,:537` and season enrollment `programs.ts:1585`) | source-verified | pass |
| Caller cannot relabel | the verify tool takes `practice` but `ecosystemFieldPracticeEligible` re-checks it against the record and the filed actions; a mismatch yields `ecosystemEvidenceValid` false (`record.practice` comparison) | source-verified | pass |
| Observable | rejection reasons (`invalid_evidence`, `missing_practice_action:<x>`, `PROGRAM_CONFLICT`) are returned | source-verified | pass |

## Trace

- Public tools: `enroll_ecosystem_market`, `enroll_ecosystem_market_season`,
  `verify_ecosystem_credits`.
- Engine: `ecosystemPracticeEligible`, `requiredActionsForPractice`,
  `ecosystemFieldPracticeEligible`, `ecosystemStackingConflict`
  (`src/farmbench/engine/ecosystem-markets.ts`); `evaluatePracticeEvidence`
  (`src/farmbench/engine/verification.ts:604`).
- Catalog: `src/farmbench/catalog/ecosystem-markets.ts`,
  `data/ecosystem-markets/programs.json`.
- Persisted state: `ecosystemMarkets.records[]` (program, field, practice, acres,
  start year).

## Notes

- The fallback in `requiredActionsForPractice` (`spray`/`harvest`/`plant` by keyword)
  only applies to practices absent from the catalog table; all three shipped
  programs are mapped explicitly.
