# Stage 1 — Orientation

Before selling, the agent needs to see the signed contract's terms, which documents are still missing, the six identity-gate states and the sample status for its lot. The generic observation surface is healthy — cash, fields, work orders, opportunities and payables are projected — but it contains **no specialty contract or identity data at all**, so the IP agent must discover the tool surface another way. This stage is the first observability break.

## What works

- `buildObservation` publishes `cashCents`, `opportunities`, `domains`, `capacity`, `pendingInputs`, `workOrderIds`, `notices`, alerts and the payable wall (`src/farmbench/engine/observe.ts:1208-1240`; [[lat.md/tools#Observations]]). `MAX_OBSERVED_OPPORTUNITIES` is 8 (`:45`), not the four cited in older cross-persona notes.
- A `specialty_sale` opportunity is published with `tool:'settle_specialty_contract'` and `requires:'a specialty contract and a matching lot'` (`src/farmbench/engine/profit-opportunities.ts:42-46`), so a discovery-oriented agent is at least pointed at the settlement tool.
- `get_specialty_terms` is a phase-`*` read tool returning either the programme id list or the full `SpecialtyProgrammeTerms` (paperwork, premium text, obligations, traps) (`src/farmbench/tools/registry/markets-specialty.ts:481-524`); its provider schema explicitly exposes `programmeId`, `programme`, `program_id` (`src/farmbench/tools/input-schema-fallbacks.json`, `tools.get_specialty_terms`).
- `sample_lot` is observable on demand: it returns `identity`, `gates`, and `failed` gate names before any settlement (`src/farmbench/tools/registry/markets-specialty.ts:460-477`), which is the only pre-sale gate readout the agent has.

## What is broken or missing for an AI agent

- **F-03 — no IP view in `get_observation`.** A source-wide search of `src/farmbench/engine/observe.ts` finds zero occurrences of `specialty`, `sample_lot` or `passedSpec`; `buildObservation` has no contract or identity fields. The signed contract seam (`state.extendedSystems.signedSpecialtyContracts`) is written by `sign_specialty_contract` and read only by `file_specialty_document`, `sample_lot` and `settle_specialty_contract` (`markets-specialty.ts:75,87,1149`); **no read tool lists signed contracts or their `documents`/`settledLotIds`**, so the agent must retain the `contractId` from the sign response in its own memory.
- **F-03 — the opportunity is blind to ordinary IP grain.** `opportunityAvailable('specialty_sale')` only matches `lot.id.startsWith('VAL-LOT-')`, `grade === 'malting'`, top-level `lot.programmeId`/`lot.contractId`, or a `productId` containing `barley` (`profit-opportunities.ts:323-332`). A harvested IP corn lot is `L-<workorder>`, `grade:'grade_1'`, `productId:'corn'`, with programme id only under `lot.specialtyIdentity` (`src/farmbench/engine/harvest.ts:365-377`), so the hint never fires for the persona's main crop ([[lat.md/compliance-trade#Specialty contracts and identity preservation]]).
- The four required documents are visible only through `get_specialty_terms`; there is no "remaining documents for this contract" field in observation. `file_specialty_document` does return `remaining` after a filing (`markets-specialty.ts:396-406`), but that is a tool response, not durable observation.
- No pre-sale alert names `sample_lot` or `file_specialty_document`; the `enablingTool` hints only appear *after* a rejection (`markets-specialty.ts:306,368,456,672,883` and the `MISSING_DOCUMENT` branch at `:665-674`).

## How to fix

- Add a `specialtyContracts` + `specialtySamples` projection to `Observation` (`src/farmbench/engine/observe.ts:1208-1240`) carrying `contractId`, `programmeId`, `status`, `filedDocuments`, `remainingDocuments`, `settledLotIds`, and per-lot `gates`/`failed`; populate from `signedContractsFor` and `lot.specialtyIdentity`.
- Widen `opportunityAvailable('specialty_sale')` (`profit-opportunities.ts:323-332`) to match `lot.specialtyIdentity?.programmeId !== undefined` and any signed contract, so IP corn/soy lots surface before the sale.
- Add `get_specialty_status` (read-only, phase `*`) and a `specialty` alert source in `buildObservation` with `enablingTool:'sample_lot'` / `'file_specialty_document'` so the enabling calls appear before a failed settlement ([[lat.md/tool-catalog#Markets and logistics]]).

## Evidence

Source-verified: `observe.ts:45,1208-1240` (zero specialty references); `profit-opportunities.ts:42-46,323-332`; `markets-specialty.ts:75,87,306,368,396-406,456,481-524,665-674,883,1149`; `harvest.ts:365-377`; `input-schema-fallbacks.json` (`get_specialty_terms`). Fixed-seed `--seed 1` probe ran only the noop driver and exercised none of this (F-12). [[lat.md/tools#Observations]] [[lat.md/tool-domains#Schema fallbacks]]
