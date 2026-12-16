# Gate 8 — Valued and refused correctly (potato)

Verdict: **Pass (source-derived; not re-probed).**

- Every outlet consumes one persisted truth: `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:476`) resolves DON/germination/bruise/moisture and the potato quality evidence; `CROP_QUALITY_REFUSED` from `cropQualityRefusal`/`saleRefusalFor` (`market-sale-paths.ts:157`).
- `effectiveGradeForLot` (`src/farmbench/engine/drying.ts:1379`) and `buildSettlementTicket` (`src/farmbench/engine/elevator.ts`) read the same values.
- Contract gate: `potato` is in `CONTRACT_DISCOUNTED_CROPS` and `CONTRACT_SALE_STRICT_CROPS` (`src/farmbench/engine/timing-curves.ts:1042-1072`); without an open buyer contract `contractSaleRefusal` returns `NO_CONTRACT` with `sign_forward_contract` as the enabling tool (`src/farmbench/engine/market-sale-paths.ts:118-132`). No 0.8 fallback is authorised for strict crops.
- A caller label cannot upgrade a bruised/blighted sample lot or bypass the contract gate.

Evidence: source-verified / committed-artifact.
