# Verification - `eco-biodiversity`

## Fixed evidence setup

- Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
- No dispatcher probe was run (not authorized). No `bun test`, no full check chain, no
  live provider.

## Commands / queries used

No `rg` binary is available in this environment, so the built-in content-search tool was
used instead of ripgrep. Patterns:

- `eco-biodiversity|eco-carbon-cover` (all `src`)
- `ecosystem` (tools/registry, engine)
- `programStackingAllowed|programStackingConflict|ecosystemStackingConflict`
- `certificationHabitatWorkRecorded|pollinator`
- `\.verification|third_party|permanence_years|credit_unit`
- `expireEcosystemRecordsForState`
- `hasDomain(` and `prerequisite` (registry availability)

Direct reads: `src/farmbench/engine/ecosystem-markets.ts` (full),
`src/farmbench/tools/registry/advanced-systems.ts:1560-1870`,
`src/farmbench/tools/registry/programs.ts:1000-1290`,
`src/farmbench/catalog/data/ecosystem-markets/programs.json`,
`src/farmbench/engine/certifications.ts:320-450`,
`lat.md/marketing-channels.md`, `lat.md/information-programs.md`,
`lat.md/finance-night.md`, `lat.md/enterprise-economics.md`.

## Verified

- Catalog row loads and validates; fields match the prompt's premise
  (`programs.json:41-63`).
- `ecosystemPracticeEligible` is practice+crop exact (`ecosystem-markets.ts:107-118`).
- Season enroll persists a record, charges 400 c/acre, and guards duplicates/stacking
  (`programs.ts:1060-1151`).
- Verification binds evidence to field and agent-filed operations
  (`ecosystem-markets.ts:200-226`, `:498-578`).
- Payment is state-priced and settles through both manual and Night paths
  (`ecosystem-markets.ts:666-758`, `advanced-systems.ts:1787-1868`, `compliance.ts:321`).
- Permanence clawback exists (`ecosystem-markets.ts:784-823`, `programs.ts:1232-1267`).

## Not verified / not verifiable from source

- Whether a fixed-seed 365-day run reaches verification and settlement (runtime not
  re-probed).
- Realized economic return per acre in a live season (requires the harness).
- Whether provider schemas admit every arg the handlers read (generated schema is
  validated only by the full check chain, which was not run). The `loggedActions` key is
  shown absent from the fallback vocabulary (EB-08).

## Evidence-class summary

| Class | Count of material claims |
| --- | --- |
| source-verified | all findings and stage gates |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

## Enhancement pass

- **Re-verified against current source**: every EB finding and the stage traces were
  re-derived from `src/farmbench/engine/ecosystem-markets.ts`,
  `src/farmbench/tools/registry/{advanced-systems,programs}.ts`,
  `src/farmbench/catalog/data/ecosystem-markets/programs.json`,
  `src/farmbench/engine/state/{advanced-systems-state,invariants-advanced-systems}.ts`,
  `src/farmbench/engine/scoring.ts` and `src/farmbench/runner/dispatcher.ts`.
- **Could not be re-verified**: runtime reachability and realized economics (no probe
  authorized; fixed setup seed 42, current ruleset, "standard diversified farm", 365
  days); the generated provider-schema vocabulary for `loggedActions` (minified generated
  JSON, no tooling run).
- **Queries used**: `ecosystem`,
  `programStackingAllowed|programStackingConflict|ecosystemStackingConflict`,
  `permanence_years|contract_years`, `program\.verification|program\.measurement`,
  `verification|measurement|permanence` in `ecosystem-markets.ts`,
  `enroll_ecosystem_market_season`, `assertEcosystemMarkets|assertStateInvariants`,
  `ecosystemPendingClawbackCents|ecosystemCreditsNavCents|ecosystemNavCents`,
  plus direct reads of the cited ranges.
- **Evidence-class summary**: source-verified - all re-checked findings and new findings;
  committed-artifact - 0; runtime-probed - 0; historical - 1 (EB-09, by absence).
- **Dispositions**: 5 confirmed, 4 corrected, 0 invalidated, 4 new (NEW-01..NEW-04).
