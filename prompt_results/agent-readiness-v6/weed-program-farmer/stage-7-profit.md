# Stage 7 — Profit

**Scope:** trace chemical, mechanical, tillage, fuel, labour, and yield effects
into harvest grade, lot value, sale cash, and NAV; compare rotated chemistry,
mechanical control, and a treadmill-chemistry control.

**Stage result (static):** the causal chain from weed decisions to grade, lot
value, cash and NAV exists in source with source-derived per-pass cost
ordering. No fixed-seed 365-day run was executed, so persona profitability is
**not** claimed (`runtime-probed` absent).

## Evidence matrix

| Gate | Detail | Source symbol | Evidence |
|---|---|---|---|
| Chemical cost | `weedCompletionCharges` prices a completed spray by the resolved weed profile: `pestTreatmentChargeCents` = 1,800 c/ac for corn/corn_early/soybean weed profile; the product is bought separately (broadleaf 1,850 c/L, grass 2,200 c/L) and consumed from inventory | `agronomy.ts#weedCompletionCharges`; `pests.ts#pestTreatmentChargeCents`, `PEST_PROFILES` weed profile; `catalog/data/products/crop_protection.json` | source-verified |
| Mechanical cost | `WEED_TOOL_ECONOMICS`: weeder 800 c/ac, hoe 1,400 c/ac, herbicide 2,800 c/ac; labour 0.4/0.6/0.1 h/ac | `application-constraints.ts#WEED_TOOL_ECONOMICS`, `#weedPassChargeCents` | source-verified |
| Fuel / wear | scheduler posts burn litres + wear per order (`postWorkOrderCosts`), diesel priced from catalog/supply shocks | `scheduler/index.ts#postWorkOrderCosts` | source-verified |
| Tillage cost | policy fuel multiplier and erosion multiplier; till fuel/wear on top of the `till` order | `tillage-policy.ts#TILLAGE_POLICIES`; `agronomy.ts` | source-verified |
| Yield effect — seedbank | `soilMemoryYieldFactor`: `1 − 0.15 × seedbank`; `fieldPestQuality`: `seedbankPenalty = 0.2 × seedbank`; both multiply the daily quality product | `yield.ts#soilMemoryYieldFactor`; `agronomy.ts#fieldPestQuality`, `physicalQualityRaw` | source-verified |
| Yield effect — carryover | `soilMemoryYieldFactor`: `1 − 0.10 × carryover` | `yield.ts#soilMemoryYieldFactor` | source-verified |
| Yield effect — rotation | `managementQuality` multiplies `refinedRotationQualityFactor` (consecutive −3%/yr, 3+ same ×0.98, root repeat ×0.96, legume ×1.02, pathogen and weed terms) | `crop-quality.ts#refinedRotationQualityFactor`; `agronomy.ts` | source-verified |
| Harvest grade | `harvestGrade` maps moisture/test weight to US No. 1 / US No. 2 / high moisture / light test weight; PHI breach forces sample grade | `harvest.ts#harvestGrade`; `crop-completion-harvest.ts` PHI block | source-verified |
| Lot value | `harvestToInventory` mints the lot with book value from yield × price; drying/moisture discounts apply | `harvest.ts#harvestToInventory`, `#moistureDiscountCents` | source-verified |
| Sale cash | `sellSpotLot` ignores caller price unless `priceIsStateDerived`; posts cash/receivables | `markets.ts#sellSpotLot` | source-verified |
| NAV / score | `scoreFarmRun` computes opening/terminal holding and forced-liquidation NAV; profit = terminal − opening; `SCORING_POLICY_HASH` binds policy v4 | `scoring.ts#scoreFarmRun`; `provenance-integrity.md` | source-verified |
| Durability | field/ledger state are canonical-hashed; invariants run after every tick; `weedChargeOrderTag` dedupe survives replay | `state/invariants.ts#assertStateInvariants`; `core/canonical.ts`; `agronomy.ts#ledgerRecordsWeedOrder` | source-verified |
| Repeatability | each weed decision is a persisted `WorkOrder` with completion truth, so a second season replays against persisted field state | `scheduler/work-orders.ts`; `field-state.ts` | source-verified |

## Static economic comparison (source-derived arithmetic)

These are per-pass, per-acre figures derived from source constants; they are
not a simulated season and do not establish profitability.

| Option | Per-pass weed cost | Product cost | Total per pass (full rate) | Resistance behaviour |
|---|---|---|---|---|
| Mechanical weeder | 800 c/ac | 0 (own a 900,000c implement) | ~800 c/ac | `resistanceStampAfterPass` +0.06 per same-mode pass; mode switch resets streak |
| Mechanical row hoe | 1,400 c/ac | 0 (own a 400,000c implement) | ~1,400 c/ac | same |
| Rotated chemistry | 1,800 c/ac | broadleaf 2.5 L/ac × 1,850 c/L = 4,625; grass 1.5 L/ac × 2,200 = 3,300 | ~6,425 broadleaf / ~5,100 grass | alternating modes resets streak → 0 increment at full rate |
| Treadmill chemistry | 1,800 c/ac | same | same | same-mode streak ≥ 2 adds 0.10 per pass; gate at peak ≥ 0.9 |

Source-derived yield penalty ceiling for an uncontrolled seedbank of 1.0:
`soilMemoryYieldFactor` weed term 0.85 × `fieldPestQuality` (1 − 0.2) = 0.68,
i.e. ~32% yield loss before the harvest grade is read (arithmetic from the two
published factors, not a run).

**Interpretation (static):** mechanical control is materially cheaper per
pass, but it requires owning an implement and only handles stages where the
ladder allows it (large weeds are refused). Rotated chemistry avoids the
resistance accumulator because alternating full-rate modes reset the streak;
the treadmill reaches the 0.9 refusal gate only after many same-mode passes,
but each such pass is also more expensive than a mechanical pass. Chemical
PHI (30 days) and plant-back (10–14 days) further constrain the season, which
mechanical passes do not.

**Economic result:** NOT re-probed. Neither the fixed-seed 365-day season path
nor a persona-specific profit result can be claimed from source alone. The
published reference-year profitability is generic and does not establish this
persona's viability, per the prompt.

## Gaps

- No caller-controlled price path into cash was found; sale price checks are
  engine derived (`priceIsStateDerived`).
- The known projection gap (F-41-2) is advisory-only and enters no settlement,
  so it does not change NAV.
