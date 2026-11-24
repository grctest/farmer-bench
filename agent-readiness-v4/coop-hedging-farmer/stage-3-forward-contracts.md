# Stage 3 — Forward contracts

**Current state: works.**

`sign_marketing_contract`, `price_hta`, `FORWARD_PREMIUM_BPS`, shortfall penalty, min-price fee, roll/cancel, `settleDueCollections` and buyer-default haircut are real. The whole forward family is stored as `type:'forward'` with a `pricingVariant` seam (`src/farmbench/engine/marketing-contracts.ts:368-412`), so HTA/basis/min-price pass the invariant (CH-13 FIXED). Roll/cancel post real ledger entries and `place_limit_order` honestly reports `fillSimulated:false` (CH-9 FIXED).

**Residual (CH-18):** granted force-majeure relief books `status:'settled'` with full `deliveredQuantity` (`src/farmbench/tools/registry/advanced-systems.ts:1238-1254`), counting excused non-delivery as performance. Source-verified, runtime not re-probed.
