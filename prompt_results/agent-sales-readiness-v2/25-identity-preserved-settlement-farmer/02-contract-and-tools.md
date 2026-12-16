# Stage 2 — Contract and tools

Question: is `specialtyMarketToolEntries` fully exposed through the dispatcher (sign, document,
sample, settle)?

## What works

- **source-verified** `specialtyMarketToolEntries` is spread into the tool grid at
  `src/farmbench/tools/registry.ts:168`, so every entry is routed by the dispatcher.
- **source-verified** The entries are `sign_specialty_contract` (order 31.2),
  `file_specialty_document` (31.5), `sample_lot` (31.7), `record_isolation` (31.8),
  `get_specialty_terms` (32) and `settle_specialty_contract` (33), all in
  `src/farmbench/tools/registry/markets-specialty.ts`.
- **source-verified** `file_specialty_document` validates the document against the programme's
  published list and is idempotent (`markets-specialty.ts:582-606`).
- **source-verified** `settle_specialty_contract` requires a real `lotId`, caps quantity at the lot,
  requires all programme documents on a contracted settlement and refuses an already-settled lot
  (`markets-specialty.ts:880-1035`).

## What is missing for an agent

- **source-verified** There is no tool that records cleanout hours directly; cleanout evidence is
  derived from sprayer-hygiene cleanouts and bin prep on the lot's field (`deriveIdentityRecord`,
  `markets-specialty.ts:269-320`). An agent that has no registered sprayer cannot produce cleanout
  evidence through this tool set alone; the enabling tool is `manage_sprayer register/clean`.
- **source-verified** `record_isolation` is the only writer of isolation evidence, and it accepts
  any caller distance (see stage 3).

No reachability defect found: all seven entries are in the grid and the settlement entry mutates
state and posts cash.
