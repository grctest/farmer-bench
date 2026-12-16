# Findings and fixes — specialty contract

Verdict **READY-WITH-GAPS**: caller marks are ignored and gates fail closed, but the terms are engine policy and isolation is self-certified.

## F1 [Medium] Isolation evidence is caller-typed

- **Where:** `src/farmbench/tools/registry/markets-specialty.ts#record_isolation` (`:698-760`) →
  `#deriveIdentityRecord` (`:299-301`) → `specialty-contracts.ts#specialtyIdentityGates`.
- **Why:** an agent can satisfy the 50 m isolation gate by entering `50`; no geometry or inspection is consulted.
- **Fix:** derive isolation from field/neighbour geometry or a bound inspection record.
- **Evidence:** source-verified.

## F2 [Medium] Programme terms are engine code, not catalog data

- **Where:** `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` (`:667`).
- **Why:** documents, premiums and tolerances cannot be changed by a catalog edit, contrary to the catalog-as-data-contract principle (`lat.md/catalog-domains.md`); no schema validates the table.
- **Fix:** move rows to a versioned catalog domain with validation, or document the exception.
- **Evidence:** source-verified.

## F3 [Low] `allMet` folds a string into the boolean AND

- **Where:** `specialty-contracts.ts#specialtyIdentityGates` (`:1253-1262`).
- **Why:** `'short'`/`'no_evidence'` are truthy; correctness depends on the parallel `cleanout` boolean.
- **Fix:** use an explicit boolean list.
- **Evidence:** source-verified.

## F4 [Low] Variety gate is weaker than the SKU gate

- **Where:** `markets-specialty.ts:327` (`varietyApproved ?? true`);
  `specialty-contracts.ts#floristVarietyRecordMet` (`:1120-1130`).
- **Why:** an absent approval flag passes; only an explicit false fails.
- **Fix:** require a persisted approval record for florist programmes.
- **Evidence:** source-verified.

## F5 [Low] Refusal names only `sample_lot`

- **Where:** `markets-specialty.ts:1217-1231`.
- **Why:** isolation/cleanout/refuge failures need different tools.
- **Fix:** map each failed gate to its enabling tool.
- **Evidence:** source-verified.

## F6 [Low] Premium cap is invisible

- **Where:** `markets-specialty.ts:1358-1363`; `MAX_IP_PREMIUM_CENTS_PER_BU` (`market-sale-paths.ts:723`).
- **Why:** at least one programme pays 800 c/bu but settles at 500 with no indication.
- **Fix:** report the uncapped premium and a cap flag.
- **Evidence:** source-verified.

## Verified working

- **source-verified** `deriveIdentityRecord` reads only persisted state; caller identity/grade/price marks are ignored and echoed at settlement.
- **source-verified** Required gates with missing evidence fail closed, and a corn_early hybrid cannot pass `ip_corn` without an in-tolerance sample.
- **source-verified** Missing documents refuse with `file_specialty_document`.
- **source-verified** The capped premium is posted to cash by `postSpecialtySettlement` and the lot is consumed.
- **source-verified** All six specialty tools are registered in the grid and routed.
