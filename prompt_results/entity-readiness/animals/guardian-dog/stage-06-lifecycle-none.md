# Stage 6 — Lifecycle timing: none by design

**Verdict:** Fully functional (source-verified; no runtime probe).

## Evidence matrix

| Gate | Detail | Source symbol | Evidence |
|---|---|---|---|
| No growth curve | `SPECIES_GROWTH_CURVES` has no `guardian_dog` entry; readers return 0/0/+∞/null instead of crashing | `engine/livestock-growth.ts#SPECIES_GROWTH_CURVES`, `weightAtAgeKg` | source-verified |
| No breeding window | `BREEDING_WINDOWS` keys are cow/ewe/doe/sow only; `breedingSpeciesForHerd('guardian_dog')` → null | `engine/livestock-breeding.ts#BREEDING_WINDOWS`; `registry-livestock-sales.ts#breedingSpeciesForHerd` | source-verified |
| Breeding action rejected | `breedLivestock` returns `PRECONDITION_FAILED` with `reason: "guardian dogs are a working-animal pair, not a gestation breeding herd"` | `registry-livestock-husbandry.ts#breedLivestock` | source-verified |
| Purchase breeding args ignored | `daysBred` only seeds breeding when `breedingSpecies !== null`; otherwise echoed in `ignoredPurchaseArgs` | `buyLivestock` | source-verified |
| No litter/weaning/growth stage | No guardian dog entry in growth/weaning/hatchery/litter paths; `animal-enterprises` cull table has none | `engine/livestock-growth.ts`; `engine/animal-enterprises.ts#CULL_PRODUCT_BY_SPECIES` | source-verified |
| No lifecycle plumbing | `SPECIES_LIFECYCLE_BASELINES.guardian_dog` exists only for manure/mortality baseline (`daysToMarket: 0`, `manureKgPerHeadPerDay: 0.5`), not a growth path | `engine/calibrated-livestock.ts#SPECIES_LIFECYCLE_BASELINES` | source-verified, committed-artifact |
| Working adult from purchase | Purchase creates an adult (`daysSinceBirth` default undefined/mature), no newborn/gestation state | `buyLivestock` | source-verified |

## Trace

Any attempt to breed a guardian dog (`manage_livestock action=breed`) is rejected
before mutation with `PRECONDITION_FAILED`. `daysBred` on purchase is ignored and
echoed. Growth/weight helpers return neutral values; `advanceHerdGestation` never
sees a dog because `breedingSpeciesForHerd` is null. No litter, weaning or
growth-stage action is exposed for the species.

## Gaps

None. The absence is intentional, enforced, and fails safely.
