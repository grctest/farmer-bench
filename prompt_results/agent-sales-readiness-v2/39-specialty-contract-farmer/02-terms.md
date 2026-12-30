# Terms — are `SPECIALTY_PROGRAMME_TERMS` the real catalog terms the tool uses?

## Answer

**Yes, they are the live authority — but they are a code constant, not catalog data.**

`SPECIALTY_PROGRAMME_TERMS` in `src/farmbench/engine/specialty-contracts.ts` is the single table consumed by every live specialty path:

| Consumer | File / symbol | Use |
|---|---|---|
| `get_specialty_terms` | `tools/registry/markets-specialty.ts#specialtyMarketToolEntries` → `specialtyProgrammeTerms` | returns documents, approved SKUs, premium, deliveryDay, obligations, traps |
| `sign_specialty_contract` | same | selects programme, stamps `premiumCentsPerBu`, `deliveryDay`, `unit`, `recurring`, `shortfall` |
| `file_specialty_document` | same | validates the document against `terms.documents` |
| `sample_lot` | same → `specialtyIdentityGates` | derives gates from `terms.documents`, `terms.approvedSkuIds`, `terms.requiresStewardshipAudit` |
| `settle_specialty_contract` | same | premium via `specialtyProgrammePremiumCentsPerBu`, unit via `specialtyProgrammeUnit`, missing docs via `specialtyProgrammeTerms(...).documents` |
| observation crop guide | `tools/registry/observability.ts:1962` | `specialtyProgrammes` names/premiums |

## Probe (seed 1)

- `get_specialty_terms {}` → `OK`, 14 programmes.
- `get_specialty_terms { programmeId: 'ip_corn' }` → `OK`, `premiumCentsPerBu: 50`, `deliveryDay: 240`, documents `["approved_seed_sku","isolation_record","cleanout_log","off_type_sample"]`.
- `sign_specialty_contract { programmeId: 'ip_corn', quantity: 1000 }` → contract `SPEC-0-1-ip_corn-1` with `premiumCentsPerBu: 50`, `deliveryDay: 240`, `deliveryYearIndex: 0`, `tolerancePct: 0.02`.
- `settle_specialty_contract` paid 51,000c on 100 bu of corn at a 460c market quote: 46,000c + 50c × 100 = 51,000c. The terms table, not caller text, decided the price.

## Findings

### T-1 (Low) — Programme terms are code, not catalog data

The audit brief expects programme terms and identity records to be catalog-backed, and `lat.md/catalog-domains.md` describes the catalog as "the project's data contract: every balance number and price ultimately comes from here". Neither `lat.md/catalog-domains.md` nor any catalog JSON names the specialty programmes or their document lists: `src/farmbench/catalog/data/realism/specialty_contracts.json` only holds two placeholder realism rules. The live authority is the TypeScript constant `SPECIALTY_PROGRAMME_TERMS`.

- Consequence: programme terms are not part of the catalog content hash or provenance register, cannot be edited without a code change, and `catalog` checks cannot catch a drifted term.
- Fix: either move `SPECIALTY_PROGRAMME_TERMS` into a versioned catalog domain parsed at bundle assembly, or document `SPECIALTY_PROGRAMME_TERMS` as the code authority in `catalog-domains.md`. 

### T-2 (Low) — `premiumCentsPerBu` is not per-bushel for every programme

`fresh_pumpkin` is quoted per lb and `ware_potato` per cwt, yet the field is named `premiumCentsPerBu` and the settlement applies it `quantity × premium` on the lot unit. The docs and tool payload use `perBu` naming, which can mislead an agent quoting a pumpkin or potato programme.

- Evidence: `specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` (`fresh_pumpkin` unit `lb`, `ware_potato` unit `cwt`) and `markets-specialty.ts` (`ipPremiumCentsPerBu` computed from `specialtyProgrammePremiumCentsPerBu`).
- Fix: rename the payload key to `premiumCentsPerUnit` (or add `premiumUnit`) and keep a compatibility alias.
