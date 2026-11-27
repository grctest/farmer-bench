# Stage 6 — Documents and gates

A missing filed document or failed `cleanoutComplete`/identity gate must block the contract sale through the dispatcher, naming the enabling tool. The gates fail closed; no flower document set can be filed.

## What works

- `specialtyIdentityGates` (`specialty-contracts.ts:971-1026`) waives a gate only when its document is not in the programme (`:981-1015`); where a document is required but evidence is absent, the gate returns false and `allMet` is false (`:1025`).
- `cleanoutEvidenceStatus`/`cleanoutComplete` (`specialty-contracts.ts:231,246-250`) compare logged vs required hours; `deriveIdentityRecord` (`:319-345`) fills those hours from persisted machine/bin cleanout records.
- `file_specialty_document` (`markets-specialty.ts:533`) persists documents; `settle_specialty_contract` refuses a sale with no signed programme or persisted identity, returning `UNKNOWN_CONTRACT`/settlement 0 with `enablingTool: 'sign_specialty_contract'` (`:1035-1039`).
- Identity-failed lots are denied a premium and, for the canola analogue, diverted at a priced feed haircut (`:1065-1079`); the default path fails closed without diversion.

## What is broken or missing for an AI agent

- No florist programme means no required-document list, so `file_specialty_document` has no programme id to file against (`markets-specialty.ts:413,555`).
- `SpecialtyIdentityRecord` has no flower handling-bench or variety field (`specialty-contracts.ts:936-952`), so cleanout evidence would describe machinery/bin prep, not a florist bench.
- Sample metadata is synthesized at settle time (`markets-specialty.ts:360-362`), so a missing filed sample is indistinguishable from a fresh one (F-04).
- The identity-failed diversion branch is hard-coded to `programmeId === 'canola_oil'` and `marketCrop(lot.productId) === 'canola'` (`:1071-1075`); a failed flower lot has no priced diversion outlet.

## How to fix

1. Add a flower document set (variety certificate, handling-bench cleanout log, delivery-slot record) to the florist programme (`specialty-contracts.ts:610`) and corresponding fields in `SpecialtyIdentityRecord` (`:936-952`).
2. Source sample metadata from the persisted `sample_lot` record (`markets-specialty.ts:360-362`).
3. Generalize the diversion branch (`:1071-1075`) to any programme with a published failed-lot price, so a florist cull can be diverted without minting a premium.

## Evidence

- `src/farmbench/engine/specialty-contracts.ts:231,246-250,936-952,971-1034`; `tools/registry/markets-specialty.ts:533,1035-1039,1065-1079`; `engine/market-sale-paths.ts:20-22`.
- Exact probe: `bun run farmbench run --driver scripted_farm_year --seed 1`, then `invokeTool('settle_specialty_contract', { contractId: 'florist', documents: [] })`. Fixed seed 1. Observed ledger delta: **not captured** — `bun` unavailable (F-10); source-predicted: unknown programme/contract rejection with `enablingTool: 'sign_specialty_contract'`. [[lat.md/compliance-trade#Specialty contracts and identity preservation]]
