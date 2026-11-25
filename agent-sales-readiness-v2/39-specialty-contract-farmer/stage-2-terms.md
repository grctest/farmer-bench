# Stage 2 — Terms

The programme terms used by the tool must be the real catalog/engine terms, with a numeric premium the settlement path consumes. Current source closes the v1 "prose-only premium" gap.

## What works

- `SPECIALTY_PROGRAMME_TERMS` (`src/farmbench/engine/specialty-contracts.ts:584-693`) holds five published programmes with `documents`, `approvedSkuIds`, `obligations`, `traps` and now explicit `premiumCentsPerBu` values: `ip_corn` 50 (`:595`), `ip_soybean` 50 (`:620`), `malting_barley` 150 (`:645`), `high_oleic_soybean` 75 (`:668`), `ethanol_processor` 25 (`:683`). The interface declares the field at `:490-491`.
- `specialtyProgrammeTerms` (`:696-706`) is the single lookup and `specialtyProgrammePremiumCentsPerBu` (`:709-719`) returns the numeric premium, zero for unknown programmes. `get_specialty_terms` (`src/farmbench/tools/registry/markets-specialty.ts:696`) exposes the same terms read-only to the agent.
- The live settlement derives the IP premium from that helper: `Math.min(MAX_IP_PREMIUM_CENTS_PER_BU, specialtyProgrammePremiumCentsPerBu(programmeId))` (`markets-specialty.ts:1070-1073`), and the sign tool stamps `premiumCentsPerBu: specialtyProgrammePremiumCentsPerBu(programmeId)` into the contract record (`:448`). [[lat.md/marketing-channels#Marketing channels#Specialty contracts]]
- `isApprovedSeedSku` and `seedSkuGateMet` (`:502-548`) consult the same terms table, so the seed gate cannot drift from the published programme.

## What is broken or missing for an AI agent

- The terms are code constants, not catalog JSON: `src/farmbench/catalog/data/realism/specialty_contracts.json` exists but the engine table is authoritative. `[[lat.md/catalog-domains#Catalog domains]]` describes catalogs as the data contract for every price; an agent reading catalog data may see different terms than settlement uses.
- `MAX_IP_PREMIUM_CENTS_PER_BU = 500` (`src/farmbench/engine/market-sale-paths.ts:199`) caps the engine-derived premium, but no published table explains why 150¢ malting and 50¢ IP sit below that cap.
- `sign_specialty_contract` returns `...terms` in its result (`markets-specialty.ts:474`), but a provider cannot name the programme in the first place (stage 6).

## How to fix

1. Load `SPECIALTY_PROGRAMME_TERMS` from the catalog with schema validation, or delete the unused catalog file to avoid two apparent sources of truth.
2. Publish the premium/cap relationship in [[lat.md/marketing-channels#Marketing channels#Specialty contracts]] and add a calibration test tying each premium to its band. [[lat.md/validity#Validity#Calibration and performance]]

## Evidence

`specialty-contracts.ts:490-491,502-548,584-719`; `markets-specialty.ts:448,474,696,1070-1073`; `market-sale-paths.ts:199`; `catalog/data/realism/specialty_contracts.json`. Source-verified; probe unavailable. [[lat.md/catalog-domains#Catalog domains]]
