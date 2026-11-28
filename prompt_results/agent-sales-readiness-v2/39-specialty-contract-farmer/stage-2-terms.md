# Stage 2 — Terms

**Works (source-verified).** `SPECIALTY_PROGRAMME_TERMS` is defined once at `src/farmbench/engine/specialty-contracts.ts:638` and consumed by the live sale/gate paths:

- `markets-specialty.ts:179` (`isSpecialtyProgrammeId`), `:814` (`get_specialty_terms` payload).
- `specialty-contracts.ts:556,597,973,987,1001,1012,1023,1045,1074,1132` (programme lookup, premium, cleanout hours, isolation, discount caps, gate documents).
- `market-system.ts:1154` and `input-market.ts:1107` (Night/system and input-market checks).
- `observability.ts:1618` (observability read).

The tool does not copy a constant: `settle_specialty_contract` and `sample_lot` look the programme up in the same array used to build the gate, so terms and enforcement cannot drift silently. Premium ceiling `MAX_IP_PREMIUM_CENTS_PER_BU` and discount cap `MAX_SPECIALTY_DISCOUNT_CENTS_PER_BU` are documented in `lat.md/marketing-channels.md#Specialty contracts` and enforced in `specialty-contracts.ts`.

**Broken / missing.** No term-stage defect. The suspected "copied constant" seam is **resolved** by the caller chain above.

**Fix.** None.

Grounding: `lat.md/compliance-trade.md`, `lat.md/marketing-channels.md#Specialty contracts`, `lat.md/catalog-domains.md`.
