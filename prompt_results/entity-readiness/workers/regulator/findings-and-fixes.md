# Findings and fixes - `counterparty.regulator`

## REG-A1 - Regulator has no named counterparty contact (Low)

- Evidence: `COUNTERPARTY.regulator` is an abstract key (`src/farmbench/engine/reputation.ts:35`); no catalog person row was located.
- Fix: Document the abstract counterparty or seed an inspector contact.
- Positive regression: Negotiation/standing resolves the regulator kind.
- Negative regression: Unknown ids are refused.
