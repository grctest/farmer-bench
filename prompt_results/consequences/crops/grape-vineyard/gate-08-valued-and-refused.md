# Gate 8 — Valued and refused correctly (grape)

Verdict: **Pass/Partial (source-derived; not re-probed).**

- `sellPerennialFruitLot` (`src/farmbench/engine/perennial-blocks.ts:1125`) settles at the lot's recorded book value with:
  - `FRUIT_REFUSED_GRADES = ['sample']` → `QUALITY_REFUSED` (295; 1179-1181);
  - `lienSaleGuard` → `SALE_REQUIRES_LIEN_RELEASE` (1182-1185);
  - `isFruitInstantSaleBasis` → `INSTANT_SALE_ONLY` (1173-1175);
  - `INVALID_SALE` for non-safe-integer value (1186-1197).
- No caller price is accepted; revenue is `lot.valueCents` (1194).
- Gap: no buyer-side discount/refusal beyond `sample`, and no cold-chain seam; the lot is an instant sale at book value (`FRUIT_INSTANT_SALE_BASIS`, 308-312).

Evidence: source-verified.
