# Stage 10 — Sale economics by quality grade

Verdict: **Partially functional (source-verified).** Grade-aware settlement is applied by every outlet, but the contract-gate guidance contradicts the enforced hard gate (H-01).

## Evidence matrix

| Gate | Result | Evidence (source-verified) |
|---|---|---|
| Exposed | PASS | `sell_spot`/`sell_direct`/`sell_channels`/`sell_specialty`/`sell_product`, `get_specialty_terms`, `sign_forward_contract`, `sign_specialty_contract` |
| Reachable | PASS | contract + inventory; no caller price accepted |
| Executed | PASS | each outlet calls `settledLotPriceCents` with `lotQualityPricingInputs(lot, hasOpenBuyerContract(...))`; `settledLotPriceCents` ignores caller prices, applies `GRADE_DISCOUNTS` |
| Effective | PASS | bruised/immature/chilled/rotted lots price lower; buyer cannot set price; contract gate enforced (`NO_CONTRACT`) |
| Observable | PARTIAL | `get_crop_guide` and field status publish a "0.8x fallback, no hard gate" contract note that is false for pumpkin/potato (H-01) |
| Settled | PASS | cash and lot value post once; `buildSettlementTicket` used where a ticket is required |
| Repeatable | PASS | grade pricing deterministic per grade table |

## Complete trace

- Base price: `pumpkin.json base_price 4¢/lb`; catalog full-yield illustration 25,000 lb/ac × 4¢ ≈ $1,000/ac vs. the `SPECIALTY_PROGRAMME_TERMS.fresh_pumpkin` premium (1¢/lb) — the contract estimate (~$600/ac) is not a realized figure.
- Settlement: `market-sale-paths.ts#settledLotPriceCents` (line 645) with `lotQualityPricingInputs` (cropId/lotId/hasStateSignedBuyer/bruise/moisture/storageQuality/refusalReason); grade adjusted via `GRADE_DISCOUNTS` (`grade-discounts.ts`); returns `refusal` for zero-payable states.
- Outlets using the same authority: `markets-tool-sell-spot.ts:632`, `markets.ts:1267`, `market-channels.ts:1305`, `markets-specialty.ts:1395`, `logistics.ts:1886`; `buildSettlementTicket` (`elevator.ts:884`) on the ticket paths.
- Contract gate: `timing-curves.ts#CONTRACT_DISCOUNTED_CROPS` includes `pumpkin`; `CONTRACT_SALE_STRICT_CROPS = { potato, pumpkin }`; `contractSaleMode` returns `'no_contract'` when no open contract in `state.market.contracts`; `settledLotPriceCents` then returns `NO_CONTRACT` refusal with `enablingTool: sign_forward_contract`. `settledLotPriceCents` also handles `contractSettlementMode`/`CONTRACT_FALLBACK_FACTOR` in harvest (`crop-completion-harvest.ts:1038-1046`).
- **H-01 (High):** `contractSettlementMode` always returns `'spot_fallback'` for discounted crops without a contract (never `'no_contract'`), so harvest applies ×0.8; simultaneously the sale gate hard-refuses. The published guidance in `registry/observability.ts` (lines ~883-896, ~2126) states "harvest and sale still work at the 0.8x spot/feed fallback (no hard gate)" — false for pumpkin. A grower who harvests without a contract gets 0.8× permanently stamped in `valueCents` and still cannot sell until a forward contract is signed; signing later does not recompute the lot value.

## Outstanding

- **H-01**.
