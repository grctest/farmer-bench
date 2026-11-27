# Stage 2: Contract and tool exposure

**Auditor question.** Is specialtyMarketToolEntries fully exposed through the dispatcher (sign, document, sample, settle)?

## Design claim

All four stages of the specialty workflow must be callable.

## Source-verified evidence

`tools/registry/markets-specialty.ts#specialtyMarketToolEntries` (`:396`) is spread into the dispatcher at `tools/registry.ts:163`. Tool names: `sign_specialty_contract` (`:400`), `file_specialty_document` (`:588`), `sample_lot` (`:653`), `record_isolation` (`:726`), `get_specialty_terms` (`:793`), `settle_specialty_contract` (`:839`). Schema fallbacks exist for all of them (`tools/input-schema-fallbacks.json`).

## Runtime / artifact evidence

Source-verified registration; committed `specialty_ip_malting_sale` scenario only lists `get_malting_n_guidance` and `sell_spot`, not the specialty workflow tools.

## Verdict

**WORKS for exposure — all entries are reachable; the evidence for actually using them is weak (stage 8).**

## Fix

None for wiring; see F-01.

