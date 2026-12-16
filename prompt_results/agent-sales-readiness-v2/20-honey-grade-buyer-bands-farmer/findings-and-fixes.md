# Findings and fixes

Severity: **High** = blocks or mints value; **Medium** = reachable but wrong or
unobservable; **Low** = provenance/evidence debt.

## F1 (Low) — `BuyerStanding.premiumPct` is persisted but settlement re-derives it

- **Where:** `src/farmbench/engine/apiary-quality.ts#BuyerStanding` /
  `#buyerStanding`; consumer `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts`
  (line ~1666); re-derivation in
  `src/farmbench/tools/livestock/registry-livestock-sales.ts`
  (`buyerStandingPremiumPct(authoritativeBand)`).
- **Observed:** the field is read only in the apiary management readout; the
  honey sale ignores it and recomputes from the band. Since both come from
  `BUYER_BAND_PREMIUM_PCT`, they agree unless persisted state is stale or forged.
- **Fix:** add an invariant `premiumPct === BUYER_BAND_PREMIUM_PCT[band]`, or
  remove the field and always derive from the band.

## F2 (Low) — `honeyGradeMultiplier` in the sale result is a readout, not the settled term

- **Where:** `tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`
  (line ~1560).
- **Observed:** the grade prices via `worstGrade → settledLotPriceCents`, while the reported multiplier is computed beside it. They agree numerically but the field is not what posts.
- **Fix:** label it as a readout and include the settled unit price in the same payload.

## F3 (Low) — No committed honey grade/band probe

- **Where:** `docs/reference/scripted-year-baseline.json` lens set.
- **Observed:** the price/cap path is source-verified but no artifact records it.
- **Fix:** add a deterministic fixture selling grade A vs. processing honey at two bands, asserting posted cents and the cap refusal.

## Non-findings (checked, no defect)

- `honeyGrade` is persisted on lots and reaches settlement through the canonical table.
- A suspended band blocks the sale; other bands cap quantity and reprice.
- Band caps are enforced refusals, not labels.
- `sell_product` settles the engine quote and rejects caller prices; honey holds gate every outlet.
