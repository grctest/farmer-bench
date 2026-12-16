# Gate 8 — Valued and refused correctly (apple)

Verdict: **Pass/Partial (source-derived; not re-probed).**

- `sellPerennialFruitLot` (`src/farmbench/engine/perennial-blocks.ts:1125`) settles at the lot's recorded book value (quality-adjusted grade × pounds × profile price), with:
  - `FRUIT_REFUSED_GRADES = ['sample']` → `QUALITY_REFUSED` (295; 1179-1181);
  - `lienSaleGuard` → `SALE_REQUIRES_LIEN_RELEASE` (1182-1185);
  - `isFruitInstantSaleBasis` → `INSTANT_SALE_ONLY` for a relabelled cooled lot (1173-1175);
  - `INVALID_SALE` for non-safe-integer value (1186-1197).
- No caller can supply a price: the revenue is `lot.valueCents` (1194).
- Gap: there is **no buyer-side discount or refusal beyond `sample` grade and no cold-chain seam**; the lot is an instant sale at book value (`FRUIT_INSTANT_SALE_BASIS`, 308-312). A held fruit lot does not lose value from holding.

Evidence: source-verified.
