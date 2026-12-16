# Gate 8 — Valued and refused correctly (strawberry)

Verdict: **Pass (source-derived; not re-probed).**

- `sellPerennialFruitLot` (`src/farmbench/engine/perennial-blocks.ts:1125`) settles at recorded book value with:
  - `FRUIT_REFUSED_GRADES = ['sample']` → `QUALITY_REFUSED` (295; 1179-1181);
  - `lienSaleGuard` → `SALE_REQUIRES_LIEN_RELEASE` (1182-1185);
  - `isFruitInstantSaleBasis` → `INSTANT_SALE_ONLY` (1173-1175);
  - `INVALID_SALE` for non-safe-integer value (1186-1197).
- The haircut is engine-owned: it comes from `SOURCE_REGISTER` tolerance via `findSource` (`fastBearingProvisionalHaircutPct`, 217-231), never a caller argument, and the sale result re-discloses it. A caller cannot reclaim `provisionalUnhaircutValueCents`.
- No caller price is accepted (revenue `lot.valueCents`, 1194).
- Gap: no buyer-side discount/refusal beyond `sample`, and no cold-chain seam.

Evidence: source-verified / committed-artifact.
