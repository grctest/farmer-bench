# Animal care expansion

> **Implementation status — Phase 2 (execution depth):** routine husbandry procedures (dehorn, castrate, tag, hoof trim, dental) are implemented. Vet calls, birth assistance, predation proofing and poultry/egg revenue were already present and are unchanged. Annual wool clipping into a saleable lot and a bounded fish-pond enterprise are now implemented (final expansion batch).


## Gap and intent

The livestock model is already deep on genetics, breeding, disease, rations, welfare, housing, dairy, apiary, and care ledgers (`lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/nutrient-herd-detail.md`, `lat.md/community-welfare.md#Animal care`). The user confirmed all of the flagged animal-care gaps are important and should be addressed directly. The missing pieces are *routine procedures and service calls*, *active predation control*, *birth intervention*, and a few profitable species/products (poultry/eggs, wool marketing, aquaculture). All yield profit this year and are in scope.

---

## 1. Routine husbandry procedures

**Gap:** `livestock-husbandry.ts` covers `herdDiscipline`, `dystociaAtCalving`, parasites, dead-stock disposal, `arrivalStandstill`, `assessTreatmentPrecision`, `shearingYield`, and treatment precision — but not the routine physical procedures every livestock farm performs.

**Proposal:** add procedures to the `manageLivestockHusbandry` action table (`tool-plumbing.md#Livestock action tables`):

- **Dehorning / disbudding**, **castration**, **ear-tagging / ID / branding**, **hoof trimming**, **dental** (where relevant).
- Each procedure: age/timing window, labour hours and skill floor, cost, pain/welfare effect, complication probability (seed-addressed), and sometimes a certification or vet requirement.
- Welfare interaction: procedures move `welfareIndex`/`welfareBand` and can affect `welfarePremiumMultiplier` and `farmMeetsWelfareStandard` (`lat.md/livestock-systems.md#Welfare and husbandry`); poor timing or botched execution lowers band and may trigger a violation (`recordViolation(state, { kind: 'welfare' })`).
- Identification ID feeds traceability (`traceabilityComplete`, `traceabilityLotId`, `lat.md/compliance-trade.md#Food safety`) and movement records (`appendHerdMovement`, `issueMovementCertificate`).
- Hoof trimming and mastitis-adjacent care link to longevity, cull value (`cullValueCents`), and milk SCC (`milkSccDiscountFactor`).

## 2. Vet call / diagnosis task

**Gap:** disease exists (`HERD_PATHOGENS`, `advanceHerdDisease`, `advanceAnimalsSeir`, SEIR, quarantine, vaccination, treatment), but there is no actionable "call the vet" service that costs money and reveals hidden disease state.

**Proposal:**

- Add `call_vet(herdId, reason)` tool: travel + visit cost, lead time, and a bounded diagnostic reveal analogous to `scoutingTruth` (`lat.md/precision-agronomy.md#Scouting`) — the vet tells you the likely pathogen and a recommended treatment/withdrawal plan, drawn from the true seeded state but limited to what a real vet could determine.
- The vet can issue prescriptions that unlock otherwise-gated treatments and can certify `reportable` disease handling (`REPORTABLE_PATHOGENS`, `orderStandstill`, `depopulationPlan`, `lat.md/livestock-systems.md#Movement, processing, and reportables`).
- Without a vet, the agent treats on suspicion: wrong treatment wastes money, extends `withdrawalTicksRemaining`, and can leave `checkLivestockSaleAllowed` blocked. This creates a real diagnostic decision.
- Emergency/night calls cost a premium and tie into `resolveNightEmergency` (`lat.md/machinery-labor.md#Hiring, morale, and comp`).
- **Org note:** the vet is an *external* delegation node, not a standing employee — the farm starts with only the owner. `call_vet` binds a diagnosis task to an external expert (`assignedBy: 'external'`), with lead time and a price, and releases it when the task closes. See `gaps/delegation-and-supervision.md#2. The hierarchy is built by hiring, not given`.

## 3. Active predation control

**Gap:** housing type sets a *predation band* (`HOUSING_GUIDE_MATRIX` in `lat.md/community-welfare.md#Housing and pasture`) but there is no task to actually reduce it.

**Proposal:**

- Add a `predator_control` husbandry action with methods: guard animals (dogs/donkeys/llamas), fencing (ties to fence infrastructure in `infrastructure-and-utilities.md` and the existing `FENCE_DOWN`/`HOUSING_GUIDE_MATRIX` bands), night penning, and trapping — each with capital/ongoing cost, effectiveness by housing/pasture context, and welfare/compliance constraints.
- Predation loss becomes an outcome of investment rather than a fixed band: base band from housing is modified by installed controls and by `fence_patrol`/`night_check` chore coverage (`TASK_KINDS`).
- Guard animals are a small enterprise asset with feed and care costs (reuse ration/reserves code) and themselves can be injured/lost.

## 4. Birth intervention

**Gap:** `lambing_watch` is a chore and `dystociaAtCalving` models risk, but there is no action to assist a difficult birth.

**Proposal:**

- Add `assist_birth(animalId)` action with success probability driven by skill, timer (how early the watch caught it), and severity from `dystociaAtCalving`. Success saves dam and offspring; failure or delay increases mortality and may require a vet call.
- Link to `giveColostrum` and `COLOSTRUM_WINDOW_DAYS`, `bodyConditionScore`/`bcsTrend` (`lat.md/nutrient-herd-detail.md#Body condition and hazards`), and `watch` chores from `delegation-and-supervision.md`.

## 5. Poultry and eggs

**Gap:** `brooder` is a `HOUSING_KIND`, but there is no poultry enterprise or egg product.

**Proposal:**

- Add `poultry` species to the animals catalog with phases (brooder → pullet → layer), a laying curve analogous to `woodLactationYieldLbPerDay`/`lactationCurveFraction` (`lat.md/livestock.md#Dairy and processing`), feed conversion via `feedForGainKg`/`SPECIES_RATIONS`, lighting and temperature effects via `thermalBandsForDay`.
- Egg output: daily egg count/weight, shell quality, grade, cooling/candling, and carton lots; spoilage/cold-chain analogous to `dairyTankTick`. Products sell through `direct-channels`, `specialty-contracts`, and `sell_product` with food-safety traceability (`salmonella`-style risk can reuse `food-safety.ts` residue/test machinery with an egg-specific test).
- `egg_collector` automation is the optional late-stage upgrade (`costed-automation-upgrades.md`); base poultry is manual.

## 6. Wool marketing

**Gap:** `shearingYield` and `shearReliefActive` credit wool and heat relief (`lat.md/livestock-systems.md#Welfare and husbandry`) but there is no saleable wool lot.

**Proposal:**

- Add wool as a product/lot with grade (fibre diameter, staple length, clean yield), seasonal price band in the market catalog, and a marketing path through `specialty-contracts`/`market-sale-paths.ts#qualityAdjustedPriceCents`/`sell_product`.
- `shear` action already conceptually exists (`shearingYield`); add the lot creation, grading, storage, and sale path plus quality loss from weather/contamination.

## 7. Aquaculture

**Gap:** none.

**Proposal:** (kept modest and this-year profitable)

- Add a `pond`/`tank` housing kind and an `aquaculture` species group (e.g. catfish/tilapia with a sub-year harvest) to the catalogs.
- Model fingerling purchase, stocking density (`stockingDensityAuHa`-analog), feed and FCR, water quality and oxygen (tie to `water-rights.ts`, `cellWeatherInputs`/temperature), disease, harvest, and product lots sold through direct/food-hub channels.
- Reuse `housing.ts`, `livestock-ration.ts`, `livestock-disease.ts`, `livestock-processing.ts`, `water-rights.ts`, and `food-safety.ts`; do not build a parallel fish engine.

## Accelerators already in the repo

- `lat.md/livestock-systems.md` — genetics/breeding, disease/health, nutrition/growth, welfare/husbandry, housing/grazing, movement/processing/reportables.
- `lat.md/livestock.md` — herds, detail levels, apiary, dairy and processing, owner load.
- `lat.md/nutrient-herd-detail.md#Body condition and hazards`, `#Reserves and mortality`.
- `lat.md/compliance-trade.md#Food safety`, `#Specialty contracts and identity preservation`.
- `lat.md/tool-plumbing.md#Livestock tools`, `#Livestock action tables`, `#Livestock sales and processing`.
- `src/farmbench/engine/livestock-husbandry.ts`, `livestock-disease.ts`, `livestock-health.ts`, `livestock-nutrition.ts`, `dairy-operations.ts`, `food-safety.ts`.

## Implementation guide

### Where to start

- `lat.md/`: `lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/nutrient-herd-detail.md`, `lat.md/compliance-trade.md#Food safety`, `lat.md/tool-plumbing.md#Livestock tools`.
- Handlers: `src/farmbench/tools/livestock/registry-livestock-husbandry.ts` (`HUSBANDRY_ACTION_HANDLERS`, `manageLivestockHusbandry`) and `registry-livestock-parasites.ts`.
- Engine: `engine/livestock-husbandry.ts`, `engine/livestock-disease.ts`, `engine/livestock-health.ts`, `engine/livestock-nutrition.ts`, `engine/livestock-processing.ts`, `engine/dairy-operations.ts` (pattern for a laying/egg curve).
- Products/markets: `engine/food-safety.ts`, `engine/market-sale-paths.ts`, `engine/direct-channels.ts`, `engine/livestock-processing.ts`.
- Catalog: `src/farmbench/catalog/animals.ts` and `catalog/data/animals/`.

### Build sequence

1. **Husbandry procedures** — add `dehorn`/`castrate`/`tag_id`/`trim_hoof`/`dental` entries to the existing action table; each routes to a small pure function with timing window, skill, cost, welfare effect, and complication draw. Update welfare and traceability records.
2. **Vet call** — add `call_vet` tool + engine function; bounded diagnostic reveal from true state (like `scoutingTruth`), a recommended treatment/withdrawal plan, and an external delegation node.
3. **Predation control** — add a `predator_control` action; modify the housing predation band by installed controls and fence condition (`FENCE_DOWN`).
4. **Birth assist** — add `assist_birth`; success driven by skill, timing, and `dystociaRisk`; feeds `giveColostrum` and mortality.
5. **Poultry/eggs** — add species + phases + laying curve; egg lots through `direct-channels`/`specialty-contracts`; food-safety test; optional `egg_collector` automation.
6. **Wool** — create wool lots on `shearingYield`, grade, and sell through `market-sale-paths`.
7. **Aquaculture** — add pond/tank housing kind + a fish species with sub-year harvest; reuse ration, disease, water-rights, processing, and food-safety paths.

### Implementation considerations

- **Stay in the existing handler table.** New actions belong in `HUSBANDRY_ACTION_HANDLERS` (or the parasite/breeding siblings) so `manageLivestock` keeps herd lookup and scoping.
- **Reuse the health machine.** Treatments and products must respect `checkLivestockSaleAllowed` / `withdrawalTicksRemaining`; new products need a sale path and a ledger account (`livestock_sales` or `other_income`).
- **Determinism:** procedure complications, diagnosis accuracy, dystocia, predation, egg noise, and fish growth each use a dedicated `RNG_STREAMS` entry addressed by seed/day/herd/animal.
- **External experts are not employees** (see `delegation-and-supervision.md`): a vet/contractor is a per-task node with lead time and a fee.
- **Capacity/bounds:** respect `FULL_INDIVIDUAL_TABLE_CAP`, `SENTINEL_SAMPLE_CAP`, `ANIMAL_PAGE_LIMIT`, `MOVEMENT_RECORD_CAP`.
- **Catalog + provenance:** new species/products are catalog JSON with schema validation and register coverage.

### Test hooks

- Unit: each procedure adjusts welfare/cost/withdrawal; vet reveals only diagnosable truth; dystocia assist timing matters; predation band moves with controls.
- Integration: eggs/wool/fish produce saleable lots with traceability and correct channel pricing.
- Property: no procedure can bypass a withdrawal gate or make a sick animal saleable.
- Golden: runs without the new optional enterprises unchanged.

## Neutrality, determinism, and tests

- **Neutral scoring:** no score for performing procedures; effects are welfare premiums, mortality/sale gating, vet costs, and product revenue. Dominance/exploit checks still pass.
- **Determinism:** procedure complications, diagnosis accuracy, dystocia outcomes, predation events, egg output noise, and fish growth draw from a dedicated `RNG_STREAMS` entry addressed by seed/day/herd/animal id.
- **Invariants:** withdrawal periods gate sale (`checkLivestockSaleAllowed`), reportable standstills gate movement, vaccination/treatment records reference real herds, product lots trace to a source herd, capacity caps (`FULL_INDIVIDUAL_TABLE_CAP`, `ANIMAL_PAGE_LIMIT`, `MOVEMENT_RECORD_CAP`) still respected.
- **Tests:** each procedure changes welfare/cost as intended; vet call reveals only diagnosable truth; predation control reduces losses; early dystocia assist saves the dam; eggs and wool sell through the correct channels with traceability; aquaculture harvest lands a saleable lot within the year; dual-basis NAV reconciles.
