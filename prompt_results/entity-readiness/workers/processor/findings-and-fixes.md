# Findings and fixes - `counterparty.processor`

## PROC-A1 - Processor is a reputation key and channel, not a named person (Low)

- Evidence: `COUNTERPARTY.processor` is a bare key (`src/farmbench/engine/reputation.ts:26`) with no catalog person row, unlike the elevator staff contact (`markets.json`).
- Fix: If person-level interaction is intended, seed a processor contact like `elevator-staff`; otherwise document the abstract counterparty.
- Positive regression: Negotiation resolves a processor counterparty kind.
- Negative regression: An unknown processor id is refused.
