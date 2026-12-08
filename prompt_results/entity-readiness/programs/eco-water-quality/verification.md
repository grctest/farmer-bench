# Verification - `eco-water-quality`

## Fixed evidence setup
Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. No runtime probe was executed; runtime behaviour is **not re-probed**.

## Verified (source-verified)
- Catalog row loads and is schema-validated; practice `nutrient_management`, soil-test measurement, 3-year contract/permanence, 250c fee, 900c price, `lb-N-reduced` unit (`catalog/data/ecosystem-markets/programs.json`; `catalog/ecosystem-markets.ts:38-52`).
- Practice/crop eligibility (`engine/ecosystem-markets.ts:107-118`).
- Season enrollment forces a 1-year contract and `permanenceYears = min(3,1)` (`engine/ecosystem-markets.ts:188`, `408-415`).
- Catalog-contract enrollment lacks duplicate/stacking guards (`tools/registry/advanced-systems.ts:1610-1652`).
- Soil-test evidence required at verification (`engine/ecosystem-markets.ts:331-342`, `449-461`); no `practiceVerified` arg (`tools/registry/advanced-systems.ts:1714-1725`).
- Payment once-guarded, catalog-priced, ledger-backed (`tools/registry/advanced-systems.ts:1787-1868`).
- `programStackingAllowed` handles FSA program ids only; ecosystem stacking is `ecosystemStackingConflict` (start-year-only) (`engine/programs.ts:78-115`; `engine/ecosystem-markets.ts:287-298`).
- NAV omits pending clawback (`engine/scoring.ts:155`).
- Ecosystem record invariants are asserted (`engine/state/invariants-advanced-systems.ts:222`, `910-963`).

## Not verified
- Dispatcher outcome and actual credit amounts for a fixed seed (no probe).
- Multi-year permanence behaviour beyond source inspection.
- Whether a 365-day run reaches terminal state without harness faults.

## Commands / queries used
- `grep -n "^export function|^export const|^export interface|^export type" src/farmbench/engine/ecosystem-markets.ts`
- `grep -rn "programStackingAllowed" src/farmbench`
- `grep -rn "ecosystemPendingClawbackCents|settledYearIndex" src/`
- `cat src/farmbench/catalog/data/ecosystem-markets/programs.json`
- direct reads of the cited files.

## Evidence-class summary
- source-verified: all matrix rows.
- committed-artifact: none relied on.
- runtime-probed: none.
- historical: none relied on.

## Result summary
Overall: **Partially functional**. Findings: 0 Critical, 3 High, 3 Medium, 2 Low.

## Enhancement pass
- **Re-verified against current source**: every EW-P1 finding was re-derived from
  `engine/ecosystem-markets.ts`, `engine/programs.ts`,
  `tools/registry/{advanced-systems,programs}.ts`, `engine/scoring.ts`,
  `engine/state/{advanced-systems-state,invariants-advanced-systems}.ts`,
  `runner/dispatcher.ts` and `catalog/data/ecosystem-markets/programs.json`.
- **Could not be re-verified**: runtime reachability and realized economics (no probe;
  fixed setup seed 42, current ruleset, "standard diversified farm", 365 days).
- **Queries used**: `ecosystem`, `programStackingAllowed`,
  `ecosystemPendingClawbackCents|ecosystemCreditsNavCents|ecosystemNavCents`,
  `permanence_years|contract_years`, `assertEcosystemMarkets|assertStateInvariants`,
  plus direct reads of the cited ranges.
- **Evidence-class summary**: source-verified - all re-checked and new findings;
  committed-artifact - 0; runtime-probed - 0; historical - 0.
- **Dispositions**: 8 confirmed, 0 corrected, 0 invalidated, 4 new (NEW-01..NEW-04).
- **Enhanced counts**: 0 Critical, 3 High, 7 Medium, 2 Low (12 findings).
