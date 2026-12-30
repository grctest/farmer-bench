# Stage 5 — Interaction with the enterprise

## Scope

Verify the input's effect reaches yield, quality or herd state at the right stage and that dependent reads consume persisted truth rather than the caller's claimed application.

## Verdict

**Partially functional.** Variety and population reach the persisted stand and harvest settlement; the crop guide's variety view is incomplete (F-S4); the yield result is honest, but the economics of the purchase price are inconsistent with the published crop indicators (F-S2).

## Evidence matrix

| Gate | Claim | Source symbol / file | Evidence class | Result |
|---|---|---|---|---|
| Executed | Plant completion writes stand yield potential from variety + population + seedQuality | `crop-completion.ts#applyPlantCompletion` (`:785`); `yield.ts#yieldPotential` (`:19`); `crop-zones.ts#plantZone` (`:503`) | source-verified | Pass |
| Effective | Harvest settlement consumes `stand.yieldPotentialPerAcre` × `cumulativeQuality` | `crop-completion-harvest.ts:754` (`biologicalYield`) | source-verified | Pass |
| Effective | Variety reweights water/pest sensitivities in the stand | `crop-completion.ts` `varietySensitivities`; `crop-zones.ts#plantZone` | source-verified | Pass |
| Effective | Persistent yield ceiling includes variety's `yieldPotentialFactor` | `annualYieldPotentialPerAcre = yieldPotential(...) × (effectData.varietyYieldFactor ?? 1)` | source-verified | Pass |
| Effective | Dependent reads use persisted stand, not caller claim | `get_field_status` (`establishmentBlockFor`); `crop-valuation.ts#growingCropValueCents`; `get_nav_breakdown` | source-verified | Pass |
| Settled | Inventory value enters NAV once (holding 1.0, forced 0.85) | `scoring.ts#computeNav` (`:852`, `:1141`); `FORCED_HAIRCUTS.inventory = 0.85` | source-verified | Pass |
| Settled | Prepaid (in-transit order) enters NAV at par | `scoring.ts:911` (`prepaidExpenses`) | source-verified | Pass |
| Settled | Seed expense posts once when seed is consumed | `postPlantingSeedExpense` (`registry-work-order-planting.ts:524`); scheduler `:1470-1505` | source-verified | Pass |
| Observable | `get_field_status` reports population/seedQuality/yieldPotential | `observability.ts:1227` → `w3-read-tools.ts#establishmentBlockFor` | source-verified | Pass |
| Observable | `get_crop_guide` reports crop variety rows | `observability.ts:1958` (`varietiesForCrop`) | source-verified | Partial (F-S4) |
| Economical | Live seed purchase cost matches the catalog economics indicator | `input-market.ts#placeInputOrder` vs `catalog/economics.ts#seedCostCentsPerAcre` | source-verified | **Fail** for four 1c/seed crops (F-S2) |
| Economical | Variety premium/discount reaches cash | `inputs.ts:252-257`; `catalog/varieties.ts#applyPremiumMultiplier` | source-verified | Partial (F-S10 rounding at 1c) |

## Trace

1. **Stand creation.** At completion, `annualYieldPotentialPerAcre` folds catalog max yield × soil class × planting fitness × seed quality × population × management-zone × seedbed × setup × establishment bonus × plow × variety yield factor. For zoned fields, `plantZone` computes the equivalent with zone yield factor.
2. **Harvest.** `biologicalYield(stand.yieldPotentialPerAcre, stand.cumulativeQuality)` is the pre-stress ceiling used by `settleZonedHarvest` / `applyHarvestCompletion` and by `growingCropValueCents`.
3. **Persisted truth.** The stand records `populationFactor`, `seedQuality`, `yieldPotentialPerAcre`, `varietyId` (when chosen), `sensitivities`, and the GDD target; reads derive from those fields. A caller-supplied `finalPlantingOverride` is rejected; a caller `forecastMinC` is ignored.
4. **Cash/ledger.** Purchase: `prepaid_expenses`/`cash`; delivery: `inventory`/`prepaid_expenses`; planting: `seed`/`inventory` (or `seed`/`cash` when no real lot is used). NAV counts inventory lot value and prepaid at par, with the forced-liquidation inventory haircut.
5. **Economics mismatch (F-S2).** `catalog/economics.ts#seedCostCentsPerAcre` deliberately substitutes `10% of gross revenue` for 1-cent-per-seed SKUs (documented in `lat.md/catalog-loaders.md:31`), but the live purchase (`placeInputOrder`) charges the raw `base_price × seedUnits`. Source arithmetic:
   - corn: gross $1,012/ac; live seed $335/ac (33%); indicator $101.20.
   - soybean: gross $805/ac; live seed $1,400/ac (174%); indicator $80.50.
   - dry bean: gross $700/ac; live seed $1,050/ac (150%); indicator $70.
   - sorghum: gross $495/ac; live seed $700/ac (141%); indicator $49.50.
   - winter wheat: gross $480/ac; live seed $13,500/ac (2812%); indicator $48.
   Opening cash is 10,000,000c ($100,000), so 40 ac of winter wheat seed ($540,000) is also unaffordable from cash even before the negative margin.

## Findings touching this stage

- F-S2 (High) — live seed cost exceeds gross revenue for four crops; indicator uses 10%-of-gross.
- F-S4 (Medium) — crop guide hides catalog-only varieties.
- F-S10 (Low) — variety premium/discount rounds away on 1-cent SKUs.

