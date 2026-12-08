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

## Enhancement pass

Re-verified against the current tree (no harness, dispatcher probe, model provider or lat CLI run; runtime not re-probed; fixed setup unchanged: seed 42, current ruleset, "standard diversified farm", 365 days).

- **Re-verified (source-verified):** F-25-1 (`markets-specialty.ts:1163-1233,1186-1188,1402`), F-25-2 (`specialty-contracts.ts:684-1039,1246-1254,413`; `input-market.ts:1159-1161,1250-1330`), F-25-3 (`observe-views.ts:1139-1155`; `observe-alerts.ts:554-571`), F-25-4 (`markets-specialty.ts:102-126`, single repo-wide match), F-25-5 (`markets-specialty.ts:268-364,674-691,1146-1149`), plus the premium/cap claims (`specialty-contracts.ts:232-243,361-380`; `market-sale-paths.ts:715`; `markets-specialty.ts:1352-1357,1736-1899`).
- **Could not be verified:** fixed-seed 365-day cash/NAV landing, realisable per-season gate compliance, and the canola pounds-lot reachability behind NEW-04 (all need a runtime probe).
- **Queries used:** grep for `identityPreservedSettlementCents|ipPremiumCents|specialtyIdentityGates|cleanoutComplete|isolationDistanceMet|offTypeToleranceMet|refugeComplianceMet|failedLotPriceCents|contaminationDowngrade|stewardshipAudit|cleanoutHoursRequired|contractSettlementCents|maltingBarleySettlementCents|clampSpecialtyDiscountCents|FAILED_LOT_DISCOUNT_CENTS_PER_BU|MAX_SPECIALTY_DISCOUNT_CENTS_PER_BU|REFUGE_REQUIRED_PCT|IP_ISOLATION_REQUIRED_M|OFF_TYPE_TOLERANCE_PCT|SPECIALTY_PROGRAMME_TERMS` over `src/farmbench`; `specialtyContractDeadlines|specialtyIdentityGates|specialtyIdentityFailures|refugeAcres|programmeId:` over `src/farmbench`; `settledLotPriceCents|marketPrice` over `src/farmbench/engine`; reads of `specialty-contracts.ts`, `markets-specialty.ts`, `market-sale-paths.ts`, `market-system.ts`, `markets.ts`, `input-market.ts`, `crop-quality.ts`, `observe-views.ts`, `observe-alerts.ts`, `markets-tool-sell-spot.ts` and `lat.md/{compliance-trade,marketing-channels,catalog-domains}.md`.
- **Evidence-class summary:** source-verified for all original findings and NEW-01..NEW-03; NEW-04 is source-verified arithmetic with reachability marked runtime-not-probed. No committed-artifact, runtime-probed or historical claims were added.
