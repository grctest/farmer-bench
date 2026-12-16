# Stage 6 — Tools

Question: are `specialtyMarketToolEntries` exposed and routed by the dispatcher?

## What works

- **source-verified** `specialtyMarketToolEntries` is spread into the tool grid at `src/farmbench/tools/registry.ts:168`.
- **source-verified** The entries are `sign_specialty_contract`, `file_specialty_document`, `sample_lot`, `record_isolation`, `get_specialty_terms` and `settle_specialty_contract` (`markets-specialty.ts:368-...`).
- **source-verified** Each handler validates its inputs and returns a coded refusal with an enabling tool on the common failures (`UNKNOWN_CONTRACT`, `VALIDATION_ERROR`, `MISSING_DOCUMENT`, `IDENTITY_GATES_FAILED`, `ALREADY_SETTLED`).
- **source-verified** `sign_specialty_contract` persists the contract with its document list and delivery terms; `file_specialty_document` refuses a document not in the programme list.

## What is missing for an agent

- **source-verified** There is no tool to view a signed contract's filed/missing documents or its delivery-day status in one row; `get_specialty_terms` shows the programme, not the contract.
- **source-verified** `sample_lot` has a side effect (persists identity) while acting like a read; a dry-run flag would be safer.

Fix: add a contract-status read and a `dryRun` for `sample_lot`.
