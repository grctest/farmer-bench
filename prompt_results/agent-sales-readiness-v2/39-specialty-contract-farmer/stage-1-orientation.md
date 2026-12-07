# Stage 1 - Orientation

Do observation and compliance reads expose programme terms, required documents and gate state?

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Terms tool | `get_specialty_terms` (`src/farmbench/tools/registry/markets-specialty.ts:765`) | source-verified |
| Contract signing tool | `sign_specialty_contract` (`:372`) | source-verified |
| Document filing tool | `file_specialty_document` (`:560`) | source-verified |
| Sampling tool | `sample_lot` (`:625`) | source-verified |
| Isolation tool | `record_isolation` (`:698`) | source-verified |
| Settlement tool | `settle_specialty_contract` (`:811`) | source-verified |
| Deadlines | `specialtyContractDeadlines` (`:102-120`) from persisted contract dates; surfaced in `namedDeadlines` per `lat.md/marketing-channels.md:21` | source-verified |
| Gate state readout | `sample_lot` returns `identity`, `gates` and `failed` (`:681-691`) | source-verified |

## Trace

An agent can sign a programme contract, file each required document, sample a lot to persist the identity gates, record isolation, and settle. The terms read publishes documents, obligations and traps. Gate state is returned per gate by `sample_lot`, so failures are named (`specialtyIdentityFailures`).

## Result

Functional. Orientation is complete enough for an agent to know what is required and which gate failed.
