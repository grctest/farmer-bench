# Gate 8 — Valued and refused correctly (sugar_beet)

Verdict: **Pass with a valuation caveat (source-derived; not re-probed).**

- Every outlet consumes one persisted truth: `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:476`) reads `sugarBeetQuality` evidence (sugar/tare/value factor) and the lot's book value; `CROP_QUALITY_REFUSED` from `cropQualityRefusal`/`saleRefusalFor` (`market-sale-paths.ts:157`).
- Coop: `sugar_beet` is in `CONTRACT_DISCOUNTED_CROPS` (`src/farmbench/engine/timing-curves.ts:1050`) but **not** `CONTRACT_SALE_STRICT_CROPS`, so an unsigned lot settles at the 0.8 spot fallback book factor (`CONTRACT_FALLBACK_FACTOR`, 1111; comment `market-sale-paths.ts:663-664`) rather than a hard refusal.
- Value-factor-above-1 cash: yes, `market-sale-paths.ts:687-698` lets a **state-derived** value factor above 1 raise the payable price to `basePrice × min(factor, 1.2)`, above the lot's settled book value. This is engine-derived (from measured sugar/tare), not caller-supplied, but it means the payable can exceed the booked lot value. See finding F1.
- `buildSettlementTicket` (`src/farmbench/engine/elevator.ts`) prices the same values; no caller price is accepted.

Evidence: source-verified / committed-artifact.
