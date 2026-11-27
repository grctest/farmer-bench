# Stage 2 — Contract and tools

The agent needs `specialtyMarketToolEntries` fully exposed through the dispatcher — sign, document, sample, settle — with schemas it can call. **Partly works:** all handlers are live and mutate real state, but four of them cannot express their only meaningful arguments through the provider-facing schema.

## What works

- `specialtyMarketToolEntries` (`src/farmbench/tools/registry/markets-specialty.ts:345`) registers `sign_specialty_contract` (`:349-489`), `file_specialty_document` (`:493-554`), `record_isolation` (`:626-692`), `get_specialty_terms` (`:695-735`) and `settle_specialty_contract` (`:742+`), all dispatched through the assembled registry.
- `sign_specialty_contract` validates the programme against `SPECIALTY_PROGRAMME_TERMS`/catalog (`:357-390`), writes a real `SignedSpecialtyContract` with premium, documents and settlement list (`:433-451`), adds a dated `delivery` scheduled item (`:452-470`), and stores it through `withSignedContracts` (`:471-487`). [[lat.md/marketing-channels#Specialty contracts]]
- `file_specialty_document` appends a validated document string (`:516-552`); `sample_lot` persists an identity record with a gate report (`:605-622`); `settle_specialty_contract` consumes the lot and posts cash (`:949-977`). [[lat.md/tool-catalog#Markets and logistics]]

## What is broken or missing for an AI agent

- **F-01:** `sign_specialty_contract`, `file_specialty_document`, `sample_lot` and `record_isolation` have no `inputSchema` and no `input-schema-fallbacks.json` entry, so their generated schemas are `['action'] ∪ COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:346-477`) — `programmeId`, `document`, `distanceM` and even `lotId`-specific keys are not reliably expressible. Dispatcher validation is broad (`src/farmbench/tools/registry.ts:300-309`), so only hand-crafted calls work.
- **F-04:** `settle_specialty_contract`'s fallback entry advertises `passedSpec`, `ipPremiumCentsPerBu`, `priceCentsPerUnit`, `offTypePct` and `isolationDistanceM`, all ignored at `markets-specialty.ts:1054-1087`.
- **F-07:** document filing is a string membership check (`:516-540`) with no evidence binding.
- No registered tool lists signed contracts, so the sign response's `contractId` must be remembered across rounds.

## How to fix

1. Add explicit fallback JSON entries/hand-written schemas for the four tools with their exact handler keys, and validate every `stringArgAny`/`numberArg` key is advertised. [[lat.md/tool-domains#Schema fallbacks]]
2. Remove ignored keys from the `settle_specialty_contract` fallback entry.
3. Bind documents to derived evidence at filing time, and expose a `get_specialty_status` read listing contracts. [[lat.md/compliance-trade#Records and logbooks]]

## Evidence

`src/farmbench/tools/registry/markets-specialty.ts:345-489,493-554,605-622,626-692,742+,949-977,1054-1087`; `src/farmbench/tools/input-schema-fallbacks.json` (399 entries; specialty sign/document/sample/isolation absent, settle present with ignored keys); `src/farmbench/tools/registry.ts:240-253,300-309`; `src/farmbench/tools/input-schema-fallbacks.ts:346-477`. Probe unavailable (shared-mount EIO).
