# Verification

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime behaviour **not re-probed** (no dispatcher probe or harness run was authorized). All conclusions are source-derived arithmetic or source reads.

## What was verified

- Tool registration: `specialtyMarketToolEntries` spread at `src/farmbench/tools/registry.ts:167`; phases M/A/E and `*` read from `markets-specialty.ts:372-811`; phase semantics from `registry-types.ts:134-163`.
- Premium path: `identityPreservedSettlementCents` consumes `passedSpec` and calls `ipPremiumCents` (`specialty-contracts.ts:361-380`); settlement computes `passedSpec` from `gates.allMet` (`markets-specialty.ts:1234`) and caps the premium (`:1352-1357`, cap `market-sale-paths.ts:715`).
- Gates: `specialtyIdentityGates` (`specialty-contracts.ts:1200-1267`) and each gate's live falsification.
- Cash posting: `postSpecialtySettlement` ledger entries (`markets-specialty.ts:1782-1804`).
- Caller price rejection: `ignoredArgs` construction (`:1258-1327`).

## What could not be verified

- A fixed-seed 365-day run showing the IP value landing in NAV/cash (no probe authorized).
- Whether a real inventory lot at seed 42 can meet all gates in one season (would require running the harness).
- Whether the 500 c/bu cap is economically intended for `premium_alfalfa` (800) beyond the source fact that it truncates.

## Queries / searches used

- `grep ipPremiumCents|identityPreservedSettlementCents|refugeComplianceMet|FAILED_LOT_DISCOUNT_CENTS_PER_BU|specialtyIdentityGates|specialtyMarketToolEntries` over `src/farmbench`.
- `grep specialtyMarketToolEntries|specialtyContractDeadlines` in `tools/registry.ts`.
- `grep specialtyContractDeadlines` over `src/farmbench` (single match = definition only).
- `grep refugeAcres|refuge_record|refugeTotalAcres` over `src/farmbench`.
- Direct reads of `specialty-contracts.ts`, `markets-specialty.ts`, `registry.ts`, `registry-types.ts`, `observe-views.ts`, `observe-alerts.ts`, `market-sale-paths.ts`, and `lat.md/{compliance-trade,marketing-channels,catalog-domains}.md`.

## Evidence-class summary

| Class | Count |
|---|---|
| source-verified | all findings F-25-1..F-25-5 and stage claims |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |
