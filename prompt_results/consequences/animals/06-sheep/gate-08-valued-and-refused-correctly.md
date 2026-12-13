# Gate 8 — Valued and refused correctly

**Verdict: pass for live/meat outlets; partial for wool (source-verified).**

## One truth, many outlets

| Truth | Outlets | Behaviour | Source |
|---|---|---|---|
| Withdrawal / quarantine / standstill / clinical sickness | `sell_product`, `sell_livestock`, auction, processor delivery, `send_to_processing`, `cull_livestock` | all call `livestockSaleGate` before removing head or cash; refusals publish stable codes | `livestock-sale-gate.ts#livestockSaleGate`; `LIVESTOCK_SALE_GATE_CODES` |
| Enabling tool | every gate refusal | `livestockSaleEnablingTool(code)` resolves a tool/action | `livestock-sale-gate.ts#livestockSaleEnablingTool` (:123) |
| Sheep carcass grade | auction, processor delivery, processing, cull quote | `sheepCarcassGradeForHerd` from persisted condition/health/quarantine/cull class; caller grade/weight args reported ignored | `livestock-processing.ts#sheepCarcassGradeForHerd` (:427); `registry-livestock-depth.ts`:402-410, :650-651; `tools/registry/markets.ts`:1642-1686 |
| Welfare | processor floor `50`, live sale discount, premium `65+` up to `8%` | `WELFARE_MINIMUM_STANDARD`, `welfarePremiumMultiplier`, `processorDeliveryAcceptance` | `livestock-welfare.ts`; `livestock-processing.ts#processorDeliveryAcceptance` (:964) |
| Wool lot grade | `sell_product product=wool` | catalog base `113c/lb` × `gradeMultiplier(lot.grade)`; caller price args ignored (`PRODUCT_PRICE_ARGS`) | `registry-livestock-sales.ts#sellLivestockProduct`; `market-sale-paths.ts#gradeMultiplier` |
| Lamb/pork lot grade | `sell_product` | settled lot grade is worst-of declared/state grade; welfare premium per source herd | `registry-livestock-sales.ts`:620-700 |
| Lot quarantine / feed safety | every product sale | `lotFoodSafetyBlock` refuses `LOT_QUARANTINED`/`FEED_SAFETY_HOLD` | `livestock-sale-gate.ts#lotFoodSafetyBlock` |
| Residue test | every product sale | `livestockResidueTest` across all lots with withdrawal provenance | `livestock-sale-gate.ts#livestockResidueTest` |

## Wool specifics

- Fleece pricing is graded, not fleece-blind: `fleeceConditionGrade` returns
  `worst(health band, fleece-age band, moisture taint)` and the lot is stamped with that
  grade at shearing; the sale reads the lot grade.
- Idempotent shearing: `applyWoolClip` refuses a second clip in the same crop year and a
  replayed legacy state by lot-id; it consumes the collectable wool bucket.
- Clip-history preservation: the lot id is deterministic `WOOL-<year>-<herdId>`, so a
  relabel or a retry cannot mint a second lot for the same year.
- Gap: there is no post-shear re-grade and no storage-quality stamp, so a contaminated or
  damp clip cannot be refused at the wool outlet (finding F-02). The only refusal on wool
  is the shared lot food-safety/withdrawal path, which does not look at fleece condition.
- Caller-supplied wool grade is not honoured: the shear handlers derive it; the collect
  path re-derives it from the herd.

Evidence class: source-verified; no runtime probe.
