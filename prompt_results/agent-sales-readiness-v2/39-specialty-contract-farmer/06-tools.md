# Stage 6 - Tools

Are `specialtyMarketToolEntries` exposed and routed by the dispatcher?

## What works

- `specialtyMarketToolEntries` (`src/farmbench/tools/registry/markets-specialty.ts:368`)
  is spread into the registry (`src/farmbench/tools/registry.ts:171`, import at
  `:82`), so every entry below is on the public surface:
  `sign_specialty_contract` (`:372`), `file_specialty_document` (`:560`),
  `sample_lot` (`:625`), `record_isolation` (`:698`),
  `get_specialty_terms` (`:765`), `settle_specialty_contract` (`:811`).
- Schemas for `settle_specialty_contract` are extended with the compatibility
  price fields (`markets-specialty.ts:817-825`), and those fields are echoed
  as ignored rather than trusted.

## What is broken or missing

- **`specialtyContractDeadlines` has no caller.** It is exported
  (`markets-specialty.ts:102-126`) but `namedDeadlines` reimplements the same
  loop against `signedSpecialtyContractsFor`
  (`src/farmbench/engine/observe-alerts.ts:577-592`). Dead/duplicate code, and
  the two copies can drift.
- **No contract cancellation or expiry tool.** A signed contract stays
  `signed` forever, and `MAX_SIGNED_SPECIALTY_CONTRACTS` is 12
  (`markets-specialty.ts:88`); once full the farm cannot sign another
  programme in the same save.
- **No read-only gate preview tool.** `sample_lot` is the only way to see gate
  state, and it mutates lot/field identity (`markets-specialty.ts:677-680`).
- **`reserveSlot` is a mode of `settle_specialty_contract`, not its own tool**
  (`markets-specialty.ts:875-896`), so a reservation consumes the settle call
  surface and returns `SLOT_RESERVED` instead of settlement.

## How to fix

1. Delete `specialtyContractDeadlines` or have `namedDeadlines` call it.
2. Add `cancel_specialty_contract` (with a published fee) and an expiry for
   undelivered contracts at year end.
3. Add `get_specialty_identity_status` (read-only).
4. Split slot reservation into `reserve_processor_slot`.
