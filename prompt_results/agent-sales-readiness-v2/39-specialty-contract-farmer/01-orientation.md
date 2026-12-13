# Stage 1 - Orientation

Do observation and compliance reads expose programme terms, required documents
and gate state?

## What works

- `get_specialty_terms` (`src/farmbench/tools/registry/markets-specialty.ts:765`)
  returns the full terms row - documents, premium, obligations, traps, unit,
  slots - for one programme or the id list for all
  (`markets-specialty.ts:781-804`).
- `sample_lot` returns the derived `identity` record, the per-gate `gates`
  object and the `failed` list (`markets-specialty.ts:674-691`), which is the
  richest pre-sale gate read.
- Signed specialty deliveries are surfaced as named deadlines with
  `enablingTool: settle_specialty_contract`
  (`src/farmbench/engine/observe-alerts.ts:577-592`).
- Contract documents still outstanding are echoed by
  `file_specialty_document` as `remaining` (`markets-specialty.ts:614-617`).

## What is broken or missing

- **No gate state before sampling.** The terms read lists required documents,
  but an agent cannot see which gates currently pass for a lot unless it calls
  `sample_lot`, which also *writes* identity onto the lot and field
  (`markets-specialty.ts:677-680`). There is no read-only gate preview.
- **No standing/buyer terms in observation.** The specialty path has no buyer
  standing readout; the only market standing tool covers
  `counterpartyStanding` (`src/farmbench/tools/registry/market-channels.ts:441-459`).
- **`specialtyContractDeadlines` is not the source of the deadline scan.** It is
  exported (`markets-specialty.ts:102`) but has no caller; `namedDeadlines`
  reimplements the same loop (`observe-alerts.ts:577-592`), so there are two
  diverging definitions.

## How to fix

1. Add a read-only `get_specialty_identity_status(lotId, programmeId)` that
   calls `deriveIdentityRecord` + `specialtyIdentityGates` without persisting
   (or add a `dryRun` flag to `sample_lot`).
2. Surface pending specialty documents and gate failures in
   `buildObservation` alongside the deadline scan.
3. Delete `specialtyContractDeadlines` or make `namedDeadlines` consume it.
