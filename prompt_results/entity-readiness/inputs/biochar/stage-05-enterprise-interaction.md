# Stage 5 — Interaction with the enterprise

**Verdict: Partially functional** (the persisted record reaches harvest yield
and value through quality; the water-holding claim never reaches soil water or
leaching; nothing reaches livestock/herd state).

## Scope

Verify the input's effect reaches yield, quality or herd state at the right
stage and that dependent reads consume persisted truth rather than the caller's
claimed application.

## Evidence matrix

| Gate | Symbol / call site | Observation | Evidence class |
|---|---|---|---|
| Persisted effect read | `soil-amendments.ts#amendmentUptakeFactor` ← `agronomy.ts` L1879 | `createAgronomySystem` reads `field.amendments` from persisted `FieldState` each tick; no caller argument | source-verified |
| Water quality path | `agronomy.ts` L2048 `waterQuality: min(1, waterChannel * … * amendmentWaterFactor(field, completedClock))` | feeds daily quality, never `SoilState.waterMm` | source-verified |
| Quality → yield | `crop-completion-harvest.ts` `biologicalYield(stand.yieldPotentialPerAcre, stand.cumulativeQuality)` | cumulative quality (average daily quality) is a yield multiplier at harvest | source-verified |
| Quality → value | `crop-completion-harvest.ts` `settledValueFactor = quality.valueFactor * …` | harvested lot carries the realized value factor; sale settlement reads the lot | source-verified |
| Persisted-truth gate | `harvestQualityOverlay` reads persisted `stand`/`field` | no caller grade/quality label is honoured; `tool-validation.ts#CALLER_ATTESTATION_ARG_KEYS` echoes `grade`/`moisturePct`/`priceCents` only | source-verified |
| N credit path | `crop-nutrients.ts#amendmentNitrogenCreditPerTick` → `agronomy.ts` L1451 | biochar has `nitrogenCreditKgHa: 0`, so this path is neutral for biochar | source-verified |
| Soil water / leaching | `soil.ts#updateSoilWithFlux`, `#nitrateLeachingKgHa` | no amendment input; biochar does not alter drainage, leaching, field capacity or soil pH | source-verified (B-3) |
| Herd / livestock | n/a | no path from field amendments to herd state | source-verified |
| Cross-boundary reads | `observe-alerts.ts` `fieldDecisionProjection.amendmentProfile` | recomputed from `field.amendments`, `isActiveAmendment` and the profiles on every observation | source-verified |

## Full trace

1. **Write.** `applySoilAmendment` persists `AmendmentRecord` on
   `state.fields[i].amendments`; the ledger debits `fertilizer` (expense).
2. **Read on tick.** `createAgronomySystem` (`agronomy.ts`) recomputes the field
   quality each tick:
   - `physicalQualityRaw` multiplies `amendmentUptakeFactor(field, completedClock)`
     → `physicalQuality` (clamped to [0,1]);
   - `waterQuality` multiplies `amendmentWaterFactor(field, completedClock)`.
   Both are aggregated into `cropStand.cumulativeQuality`.
3. **Harvest settlement.** `crop-completion-harvest.ts` reads the persisted
   `stand.cumulativeQuality`:
   - `biologicalYield(stand.yieldPotentialPerAcre, stand.cumulativeQuality)`
     sets harvested yield;
   - `quality.valueFactor` enters `settledValueFactor`, stamped onto the
     harvested inventory lot.
4. **Sale settlement.** Sale tools settle the lot from persisted quality factors
   (not caller labels); no amendment-specific gate exists after harvest.
5. **Observation.** The field's `amendmentProfile` and the amendment alerts are
   derived from the same persisted records.
6. **Effect boundary.** The only enterprise variables reachable from biochar are
   the harvest quality components (physical, water). There is no persisted soil
   effect (water/pH/OM/leaching) and no herd effect.

## Gate result

- **Reaches yield/quality at the right stage**: yes, through quality at every
  tick and at harvest.
- **Consumes persisted truth**: yes — no caller-claimed application or grade is
  read.
- **Reaches soil state (water holding)**: no (B-3).
- **Reaches herd state**: n/a (not applicable to a field amendment).
