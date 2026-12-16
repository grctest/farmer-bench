# Gate 8 — Valued and refused correctly (soybean)

Verdict: **Pass (source-derived; not re-probed).**

- Every outlet consumes `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:476`), which resolves grade from lot DON/germination/bruise/moisture before pricing; `cropQualityRefusal` + `saleRefusalFor` emit `CROP_QUALITY_REFUSED` with the disposal fallback.
- `effectiveGradeForLot` (`src/farmbench/engine/drying.ts:1379`) and `buildSettlementTicket` (`src/farmbench/engine/elevator.ts`) read the same values.
- Specialty truth: `SPECIALTY_PROGRAMME_TERMS`/`specialtyIdentityGates`/`identityPreservedSettlementCents` (`src/farmbench/engine/specialty-contracts.ts`) gate food-grade/high-oleic programmes; `IP_BACKED_SOYBEAN_PROGRAMMES` (`src/farmbench/engine/timing-curves.ts:1114`) lists `ip_soybean`/`high_oleic_soybean`.
- Soybean is not in `CONTRACT_DISCOUNTED_CROPS` (`timing-curves.ts:1042`), so no 0.8 fallback applies; a caller label cannot clear a refusal or mint a premium.

Evidence: source-verified / committed-artifact.
