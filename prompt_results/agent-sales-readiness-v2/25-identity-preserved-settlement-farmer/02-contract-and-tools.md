# Stage 2 - Contract and tools

Question: is `specialtyMarketToolEntries` fully exposed through the dispatcher (sign, document, sample, settle)?

## Evidence chain

- Entry list: `src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries` (`markets-specialty.ts:368`) contains six tools: `sign_specialty_contract` (`:372`), `file_specialty_document` (`:560`), `sample_lot` (`:625`), `record_isolation` (`:698`), `get_specialty_terms` (`:765`), `settle_specialty_contract` (`:811`).
- Dispatcher registration: `src/farmbench/tools/registry.ts:82` imports the entries and `:171` spreads them into the registry, so all six are reachable through the public surface.
- Effects:
  - sign writes a `SignedSpecialtyContract` through `withSignedContracts` (`markets-specialty.ts:372-556`).
  - file appends a document to a signed contract, idempotent on duplicates (`:595-618`).
  - sample derives and persists identity on lot and field (`:674-680`).
  - record isolation persists `isolationDistanceM`/`isolationRequiredM` (`:735-746`).
  - settle consumes head and posts cash (`:1611-1648`; `postSpecialtySettlement` at `:1754-1822`).

## What works

Every entry in the group is registered and does a real state mutation; none is a stub. Settlement requires the programme's documents when a contract id is used (`markets-specialty.ts:1011-1038`).

## What is broken or missing

- The group has no tool that lists signed contracts or filed documents; the agent must track contract ids itself.
- `file_specialty_document` is only enforced when the settlement call passes a `contractId`; a settlement against a sampled lot identity with no contract skips the document requirement entirely (see stage 3).
- `record_isolation` accepts any non-negative distance and persists it, marking `isolationMet` in its response; the gate later re-checks it, so a short distance is stored rather than refused (fail-closed at settlement, but the record looks like progress).

## Agent impact

The whole tool family is exposed and functional; the gaps are bookkeeping/visibility, not missing routes.

## Fix

- Add `list_specialty_contracts` (contracts, programme, documents filed/required, settled lot ids).
- Have `record_isolation` refuse or flag a distance below `IP_ISOLATION_REQUIRED_M` in its code, not only in the payload.
