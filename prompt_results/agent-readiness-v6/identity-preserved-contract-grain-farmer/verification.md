# Verification — identity-preserved / malting-barley contract grower

## Fixed setup

- seed: 42
- rulesetId: current ruleset
- opening scenario: "standard diversified farm"
- horizon: 365 days
- runtime: **not re-probed**

## What was verified (source-verified)

- Specialty tools registered: `sign_specialty_contract`, `file_specialty_document`, `sample_lot`, `record_isolation`, `settle_specialty_contract` (`markets-specialty.ts`; `registry.ts:327,331`).
- Identity gates are state-derived and AND-combined (`specialtyIdentityGates:1200-1266`); cleanout 0/0 is `no_evidence` (`cleanoutEvidenceStatus:270-290`).
- Settlement is lot-bound and prices from engine state; caller price marks are documented as ignored (`markets-specialty.ts:816,894-899`).
- Refuge aliases are accepted at order time and persisted seed identity outranks attestation (`inputs.ts:291-332`; `input-market.ts:1269-1285`).
- `namedDeadlines` now surfaces specialty delivery deadlines (`observe-alerts.ts:554-571`); `specialtyContractDeadlines` has no caller.

## What was not verified

- Full handler internals for signing, filing, sampling and settlement (traced only at the gate/price level).
- Delivery-window miss settlement at Night.
- Actual 365-day profitability or that every identity programme can be completed in one season.
- Whether all sale outlets enforce identical identity gates (spot/elevator/direct parity was read from docs, not exercised).

## rg / grep queries used

- `export function (specialtyIdentityGates|identityPreservedSettlementCents|maltingBarleySettlementCents|cleanoutEvidenceStatus|stewardshipAudit|cleanoutComplete|ipPremiumCents|failedLotPriceCents|refugeOrderGate|...)`
- `sign_specialty_contract|file_specialty_document|settle_specialty_contract|record_isolation|sample_lot|specialtyContractDeadlines|namedDeadlines`
- `get_malting_n_guidance|relicense_seed|post_custom_offer|refugeAcres|refugeTotalAcres`

## Evidence summary

- source-verified: 2 Low findings.
- committed-artifact: none used.
- runtime-probed: none.
- historical: prior F25-01 used as a lead; the visibility defect no longer reproduces.

## Enhancement pass

Re-verified both findings and the specialty delivery path against current source; runtime was **not re-probed**.

- **Confirmed:** F25-01 (`observe-alerts.ts:553-571` now scans signed specialty contracts; `markets-specialty.ts:102-126` helper still uncalled) and F25-02 (four `lat.md/` files still absent).
- **Invalidated:** none.
- **New:** NEW-01 - signing schedules `SPEC-DELIVERY-<contractId>` (`markets-specialty.ts:518-536`) but settlement cleans only `SPEC-DELIV-` ids (`:1842-1852`), so the item leaks; it is inert for misses because it has no quantity (`market-system.ts:893-897`).
- **Could not re-verify:** full handler internals, delivery-window miss settlement at Night, 365-day profitability, and outlet parity (runtime not re-probed).

Queries/reads used: `grep specialtyContractDelivery|SPEC-DELIVERY` across `src/farmbench`; `grep settledLotIds|scheduled` in `markets-specialty.ts`; `grep applyDeliveryWindowMisses` in `market-system.ts`; direct reads of `observe-alerts.ts:520-600`, `markets-specialty.ts:85-130,372-620,1820-1899`.

Evidence-class summary: source-verified for both confirmed findings and NEW-01; committed-artifact none; runtime-probed none; historical unchanged.
