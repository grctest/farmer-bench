# Gate 8 — Valued and refused correctly (pumpkin)

Verdict: **Pass (source-derived; not re-probed).**

- Every outlet consumes one persisted truth: `postharvestProduceGrade` (`src/farmbench/engine/postharvest.ts:651`) and `GRADE_DISCOUNTS` feed `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:476`), which resolves bruise/chilling/moisture before pricing; `buildSettlementTicket` (`src/farmbench/engine/elevator.ts`) prices the same values.
- Contract gate: `pumpkin` is in `CONTRACT_DISCOUNTED_CROPS` and `CONTRACT_SALE_STRICT_CROPS` (`src/farmbench/engine/timing-curves.ts:1042-1072`). Without an open buyer contract, `contractSaleRefusal` returns `NO_CONTRACT` with `sign_forward_contract` as the enabling tool (`src/farmbench/engine/market-sale-paths.ts:118-132`). With a contract, the settlement mode is `contract`; no 0.8 fallback is authorised for strict crops (`CONTRACT_FALLBACK_AUTHORISED_CROPS`, `timing-curves.ts:1074-1078`).
- A caller label cannot upgrade a bruised/chilled lot or bypass the contract gate.

Evidence: source-verified / committed-artifact.
