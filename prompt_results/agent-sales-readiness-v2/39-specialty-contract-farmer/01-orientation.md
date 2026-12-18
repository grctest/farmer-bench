# Stage 1 — Orientation

Question: do observation and compliance reads expose programme terms, required documents and
gate state before an agent acts?

## What works

- **source-verified** `get_specialty_terms` returns either the list of programme ids or one
  programme's full terms (documents, approved SKUs, premium, obligations, traps, delivery
  day/slots, unit, shortfall rate). `src/farmbench/tools/registry/markets-specialty.ts#get_specialty_terms`
  (entry order 32) → `src/farmbench/engine/specialty-contracts.ts#specialtyProgrammeTerms`.
  Probe: `get_specialty_terms {programmeId:"ip_corn"}` returned documents
  `["approved_seed_sku","isolation_record","cleanout_log","off_type_sample"]`, premium 50,
  delivery day 240.
- **source-verified** A signed specialty delivery appears as a named deadline with
  `settle_specialty_contract` as the enabling tool:
  `src/farmbench/engine/observe-alerts.ts#namedDeadlines` (`:655-672`) →
  `signedSpecialtyContractsFor`.
- **source-verified** Filed documents are persisted on the contract and the missing list is
  returned on refusal: `markets-specialty.ts#file_specialty_document` (`:553-617`); the
  `MISSING_DOCUMENT` payload names `missing[]` and `enablingTool: 'file_specialty_document'`
  (`:1021-1031`).
- **source-verified** The marketing sales slice lists identity-preserved lots with the
  programme premium and `enablingTool: 'settle_specialty_contract'`:
  `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` (`:1660-1676`).
- **source-verified** `get_market_offers` publishes a specialty document table
  (`src/farmbench/tools/registry/observe.ts#SPECIALTY_CONTRACT_DOC_ROWS`, `:173-191`,
  emitted at `:1762`).

## What is broken or missing for an agent

- **source-verified** There is no read-only per-lot gate state. The only tool that returns
  `specialtyIdentityGates`/`failed[]` is `sample_lot`, and it *persists* the derived identity
  onto the lot and field (`markets-specialty.ts#sample_lot` `:618-690`,
  `#withLotIdentity`/`#withFieldIdentity` `:152-184`). An agent must mutate state to inspect a
  gate.
- **source-verified** Observation does not expose required documents, filed documents, or
  gate state per signed contract. The deadline row carries only id/kind/due day/amount/enabling
  tool (`observe-alerts.ts:655-672`), and the sales slice carries only premium and enabling
  tool (`observe-views.ts:1660-1676`).
- **source-verified** `SPECIALTY_CONTRACT_DOC_ROWS` covers only malting barley, IP corn and IP
  soybean (`observe.ts:173-191`) while `SPECIALTY_PROGRAMME_TERMS` has fourteen programmes
  (`specialty-contracts.ts:667-1029`), so the orientation table is a stale subset.
- **source-verified** The `identityPreserved` slice filters on a top-level `lot.programmeId`
  (`observe-views.ts:1663`), which `InventoryLotState` does not declare
  (`engine/state/storage-state.ts:40`; harvest lots carry it only structurally through
  `harvest.ts#harvestToInventory` `:938-940`). `sample_lot` writes only
  `specialtyIdentity`, so a sampled contract lot is invisible in that slice.

## Fix

1. Add a read-only `get_specialty_status` (or extend `get_market_offers`) that projects, per
   signed contract and per candidate lot: required documents, filed documents, and
   `specialtyIdentityGates(programmeId, deriveIdentityRecord(...))` with `failed[]` and a
   per-gate enabling tool. Keep `sample_lot` as the evidence writer, not the only reader.
2. Derive `SPECIALTY_CONTRACT_DOC_ROWS` from `SPECIALTY_PROGRAMME_TERMS` instead of
   hand-copying three programmes (`observe.ts#SPECIALTY_CONTRACT_DOC_ROWS`).
3. Fix the `identityPreserved` filter to read `lot.specialtyIdentity?.programmeId` as well as
   the legacy top-level field (`observe-views.ts:1660-1676`).

Evidence: **source-verified** plus **runtime-probed** (`sample_lot` output in stage 7).
