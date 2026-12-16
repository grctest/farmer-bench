# Stage 1 — Orientation

Question: do observation and compliance reads expose programme terms, required documents and gate
state?

## What works

- **source-verified** `get_specialty_terms` returns one programme's full terms or the list of ids (`markets-specialty.ts:765-805`); the terms include documents, approved SKUs, premium, obligations, traps, delivery day/slots, unit and shortfall rate (`specialty-contracts.ts:520-560`).
- **source-verified** Signed specialty deliveries appear as named deadlines in observation with `settle_specialty_contract` as the enabling tool (`observe-alerts.ts:652-657`), and the marketing view publishes the premium (`observe-views.ts:1661`).
- **source-verified** Contract documents filed so far are persisted on the contract (`contract.documents`, written by `file_specialty_document`), and the missing list is returned in `MISSING_DOCUMENT` refusals (`markets-specialty.ts:1000-1015`).

## What is missing for an agent

- **source-verified** There is no read-only per-lot gate state; the only way to see the gates is `sample_lot`, which persists a sample (`markets-specialty.ts:674-690`).
- **source-verified** Observation does not list required documents or filed documents per contract; the agent must call `get_specialty_terms` and remember the contract state.

Fix: publish a read-only contract/lot gate report and the missing-document list in observation.
