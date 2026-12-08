# Verification - `eco-carbon-cover`

## Fixed evidence setup
Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. No runtime probe was executed; runtime behaviour is **not re-probed**.

## Verified (source-verified)
- Catalog row loads and is schema-validated (`catalog/data/ecosystem-markets/programs.json`; `catalog/ecosystem-markets.ts:38-52`).
- `ecosystemPracticeEligible` enforces practice + eligible crop (`engine/ecosystem-markets.ts:107-118`).
- Season enrollment persists one record with guards; catalog-contract enrollment persists without duplicate/stacking guards (`tools/registry/programs.ts:1013-1176`; `tools/registry/advanced-systems.ts:1576-1702`).
- Evidence authority is state-bound; no `practiceVerified` arg (`tools/registry/advanced-systems.ts:1705-1785`; `engine/ecosystem-markets.ts:498-578`).
- Payment is catalog-priced, once-guarded and ledger-backed (`tools/registry/advanced-systems.ts:1787-1868`).
- Clawback debits fines/cash; NAV omits pending clawback (`tools/registry/programs.ts:1180-1285`; `engine/scoring.ts:155`).
- Ecosystem record invariants are asserted (`engine/state/invariants-advanced-systems.ts:222`, `910-963`), unlike `programsState`.

## Not verified
- Dispatcher outcome and actual credit amounts for a fixed seed (no probe).
- Long-run permanence behaviour beyond a single season.
- Whether a 365-day run reaches terminal state without harness faults.

## Commands / queries used
- `grep -n "^export function|^export const|^export interface|^export type" src/farmbench/engine/ecosystem-markets.ts`
- `grep -rn "ecosystemPendingClawbackCents|ecosystemCreditsSettled|settledYearIndex" src/`
- `grep -rn "name: '.*ecosystem|advancedSystemsToolEntries" src/farmbench/tools/registry/*.ts`
- `cat src/farmbench/catalog/data/ecosystem-markets/programs.json`
- direct reads of the cited files.

## Evidence-class summary
- source-verified: all matrix rows.
- committed-artifact: none relied on.
- runtime-probed: none.
- historical: none relied on.

## Result summary
Overall: **Partially functional**. Findings: 0 Critical, 2 High, 3 Medium, 2 Low.

## Enhancement pass
- **Re-verified against current source**: every EC-P1 finding was re-derived from
  `engine/ecosystem-markets.ts`, `tools/registry/{advanced-systems,programs}.ts`,
  `engine/scoring.ts`, `engine/state/{advanced-systems-state,invariants-advanced-systems}.ts`,
  `runner/dispatcher.ts` and `catalog/data/ecosystem-markets/programs.json`.
- **Could not be re-verified**: runtime reachability and realized economics (no probe;
  fixed setup seed 42, current ruleset, "standard diversified farm", 365 days), and the
  minified generated provider-schema table.
- **Queries used**: `ecosystem`, `ecosystemStackingConflict|ecosystemEnrollmentDuplicate`,
  `permanence_years|contract_years`, `program\.verification|program\.measurement`,
  `ecosystemPendingClawbackCents|ecosystemCreditsNavCents|ecosystemNavCents`,
  `assertEcosystemMarkets|assertStateInvariants`, plus direct reads of the cited ranges.
- **Evidence-class summary**: source-verified - all re-checked and new findings;
  committed-artifact - 0; runtime-probed - 0; historical - 0.
- **Dispositions**: 5 confirmed, 2 corrected, 0 invalidated, 4 new (NEW-01..NEW-04).
- **Enhanced counts**: 0 Critical, 3 High, 7 Medium, 1 Low (11 findings).
