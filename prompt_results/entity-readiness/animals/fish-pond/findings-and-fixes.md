# Findings and fixes - fish pond

Ranking: **Critical** (core-loop blocker, state corruption, harness crash or money mint), **High** (advertised capability dead, materially misleading, economically exploitable or major compliance gap), **Medium** (partial mechanic, hidden state or material agent friction), **Low** (localized schema/document/helper drift).

Every finding is source-derived in this audit; none is runtime-probed. Finding ids from the previous audit are preserved only where the finding still reproduces.

## Critical

### FP-20 - The fish harvest work order cannot be activated by any catalog machine

- **Evidence (source-verified):** `createFishHarvestWorkOrder` books a `harvest` order with `effectData {kind:'harvest_crop', cropId:'fish'}` and no machine (`animal-enterprises.ts:767-808`). `activate_work_order` requires a machine and operator and runs `machineCapabilityVerdict` (`registry-work-order-activation.ts:921-940`). For `harvest_crop` the verdict requires a header whose `crop_scope` covers `fish`, or a catalog-scoped harvest implement covering `fish` (`machine-capability.ts:830-993`, `90-102`). The shipped `grain_header_20ft` and `corn_header_8row` scopes contain only catalog crops, and no implement names `fish` (`src/farmbench/catalog/data/equipment.json`). Binding a header is refused even earlier (`registry-work-order-activation.ts:1419-1434`). The scheduler's auto-dispatch uses the same verdict (`scheduler/index.ts:1044, 1221, 1749`). `harvestFishPond` refuses anything but an `active` order (`animal-enterprises.ts:1309-1327`), so the only successful harvest in the repo is a test that writes `status:'active'` by hand (`tests/unit/entity-readiness/animals-fish-pond.test.ts:86-93`).
- **Impact:** the core production-to-market loop never completes through public tools; no fish lot can be created from a real pond.
- **Fix:** make pond harvest a non-header operation. Either stamp `domain:'livestock'` on the fish order and exempt `harvest_crop` with a crop id outside the crop catalog from the header-scope gate in `machineCapabilityVerdict`, or give `createFishHarvestWorkOrder` a dedicated activation path that binds a crew/operator (no combine header). Keep non-fish harvest gates unchanged.
- **Regression:** positive - a dispatcher-level test creates, activates and harvests a pond without writing `status:'active'` by hand and sells the lot. Negative - a grain harvest still requires a matching header.

### FP-21 - Fish refusal codes are unregistered and become harness errors

- **Evidence (source-verified):** the fish handlers return `POND_LIMIT_REACHED`, `FIELD_NOT_OWNED`, `FIELD_ALREADY_PONDED`, `FINGERLING_CAP_EXCEEDED`, `WORK_ORDER_REQUIRED`, `WORK_ORDER_NOT_ACTIVE`, `NO_SURVIVORS`, `ALREADY_CARED`, `ALREADY_AERATED`, `ALREADY_TREATED`, `NOTHING_TO_REPAIR`, `DEAD_FISH_NOT_SALEABLE` (`animal-enterprises.ts:1108-1110, 1116-1133, 1225-1232, 1310-1327, 1338, 1466-1471, 568-570, 630-632, 704, 1571-1583`). None is in `TOOL_RESULT_CODE_LITERALS`, `BOUNDARY_RESULT_CODES`, `CANONICAL_TOOL_ERROR_CODES` or `ERROR_CODES` (`tools/tool-codes.ts`, `core/errors.ts:11-51`). The dispatcher treats an unregistered code as a harness fault (`runner/dispatcher.ts:1575-1588`) and the provider day ends `agent_failure`/`harness_error` (`providers/session.ts:1358-1360`), making the attempt non-rankable.
- **Impact:** ordinary guarded actions - the very first build attempt on the leased opening field, a harvest without an active order, a repeated care visit - poison the run.
- **Fix:** register every handler code in `TOOL_RESULT_CODE_LITERALS` (or add them to `DOMAIN_REJECTION_CODES` *and* make `isKnownToolCode` consult that set), and add a boundary test that every literal returned by `AnimalEnterpriseResult.code` is known. Prefer reusing canonical codes where one exists (`POND_NOT_STOCKED` is already registered).
- **Regression:** positive - each of the listed refusals yields a domain rejection, unchanged state and no harness fault. Negative - a genuinely unregistered code still fails loudly.

## High

### FP-22 - Pond repair mints NAV at hundreds of times its cost

- **Evidence (source-verified):** `repairFishPond` charges `restore * POND_REPAIR_CENTS_PER_POINT` (400c/point) (`animal-enterprises.ts:705-738`, constant at `126`), while the structure's NAV is `capitalCents * condition/100`. Each stocked Night wears at least 2 points (`991-1009`), so a 40-acre pond (16,000,000c capital) loses >= 320,000c NAV per Night and one repair call restoring 100 points costs 40,000c for the entire 16,000,000c holding basis (8,000,000c forced). The committed FP-14 test repairs a worn pond to 100% and checks NAV equals the quote but never checks the price paid (`tests/unit/entity-readiness/animals-fish-pond.test.ts:530-584`).
- **Impact:** the score is dual-basis NAV (`scoring.ts#scoreFarmRun`), so a few cheap tool calls dominate every real operating decision for the whole entity.
- **Fix:** in `repairFishPond` price each point from the structure's own full-condition basis (for example `structureNavBasisCents/100` per point) rather than a flat constant, and add an invariant or test that repair cost is of the same order as the NAV it restores.
- **Regression:** positive - repairing N points costs approximately the NAV it restores and NAV stays equal to the resale quote. Negative - repair at full condition is refused with a registered code and NAV is unchanged.

### FP-23 - Selling a pond's structure leaves a live pond with no NAV asset

- **Evidence (source-verified):** a pond creates a `structures[]` row with the pond id (`animal-enterprises.ts:1182-1192`). `sell_structure` accepts any structure id, checks only active work-order occupancy and liens, removes the structure and pays cash (`tools/registry/structures.ts:197-279`). `structureInUse` does not see the pond, and nothing removes the `aquaculture.ponds` entry. `assertExpansionState` never checks that a pond has a structure.
- **Impact:** state desync between the enterprise and its capital asset, and an economic exploit: at condition 100 the sale recovers about 97% of the pond capital while the pond keeps producing (condition has no operational effect, FP-24), turning a 400,000c/acre commitment into roughly 12,000c/acre. It is one-shot per pond, but it distorts every viability comparison.
- **Fix:** in `structureInUse` (`tools/registry/structures.ts:134-172`) add an aquaculture branch mirroring the existing energy-site/digester branches (refuse while a pond with that id exists), and add `aquaculture` as a `retire_enterprise` target (`tools/registry/diversification.ts:644-715` currently retires only livestock, apiary, energy and digester) that removes the pond and structure together; add an invariant that every pond id resolves to a structure.
- **Regression:** positive - selling an unrelated barn is unchanged. Negative - selling a live pond structure is refused with an enabling tool.

## Medium

### FP-02 - Pond care requires a hired worker but reserves no capacity, and the owner is excluded

- **Evidence (source-verified):** `careForFishPond`/`aerateFishPond`/`treatFishPond` search `state.labour?.workers` with `workerAvailable(candidate, 1)` but never write worker hours or post wages (`animal-enterprises.ts:571-580, 633-642, 1472-1481`); the owner (`W-owner`, not in `workers[]`) can never do the chore. The 500c is posted to `feed`. Compare apiary chores, which let a fit owner cover (`beeChoreWorkerAvailable`).
- **Fix:** reserve crew hours through the scheduler capacity seam (or `recordCareTask` with worker hours), accept `W-owner` when fit, and post the labour cost.
- **Regression:** positive - one hand cannot service 20 ponds in one phase for free. Negative - an owner-only farm can care once per pond per day.

### FP-04 - No named pond disease model behind the numeric pressure

- **Evidence (source-verified):** `diseasePressurePct` is a 0..100 number (`animal-enterprises.ts:532-552`); `treatFishPond` subtracts 50 and adds 5 health (`648-654`); there is no pathogen identity, case record or withdrawal.
- **Fix:** add a named pond pathogen table and case state in `animal-enterprises.ts` (mirroring `HERD_PATHOGENS`), and have `treat_fish_pond` clear named cases with a persisted record.
- **Regression:** positive - a case appears under pressure and treat clears it. Negative - a caller label cannot clear it.

### FP-24 - Pond condition has no operational effect and resets to 100 after harvest

- **Evidence (source-verified):** nothing in `advanceAquacultureNight` or the harvest reads `conditionPct`; a 0-condition pond keeps producing. Harvest strips `conditionPct` (`animal-enterprises.ts:1397-1402`) and `fishPondStatus` returns `conditionPct: pond.conditionPct ?? 100` (`409`).
- **Fix:** make low condition raise mortality/lower oxygen (or refuse stocking) and read the structure's persisted condition in status instead of defaulting to 100.
- **Regression:** positive - a 0-condition pond loses survival until repaired. Negative - a repaired pond returns to baseline.

### FP-25 - Pond water bypasses the water-rights authority and failed-well gates

- **Evidence (source-verified):** `pondWaterSupplyL` reads `allocationMl ?? annualLimitMl` and `capacityLpm`, never `right.usedMl`, `remainingMlForRight`, the source-reliability curve or `failedInfrastructureKinds` (`animal-enterprises.ts:458-497`); irrigation settlement does debit `usedMl` (`water-rights.ts:1935`). No pumping energy is charged. `pondDroughtSeverity` uses raw daily weather while the water authority uses the drought event and climate regime.
- **Fix:** reuse `remainingMlForRight`/`droughtAvailabilityForSource`, debit used volume, gate on serviceable wells and price pumping energy.
- **Regression:** positive - a pond and an irrigation order cannot both consume the full annual right. Negative - a pond with no water seam still gets the bounded catchment.

### FP-26 - Survival floor caps mortality at 60%; mass-mortality marker unreachable

- **Evidence (source-verified):** `survivalPct = max(40, ...)` and `surviving = round(fingerlings*survival/prev)` (`animal-enterprises.ts:908-921`); maximum single-night mortality is 1.85% (`0.005*(1+2.7)`), far below `POND_MASS_MORTALITY_SHARE = 0.5` (`132`), so the mass-mortality branch (`1061-1067`) never fires.
- **Fix:** remove the artificial floor (or document a collapse threshold with a durable failed state and recovery path) and fire the marker from the real share.
- **Regression:** positive - a fouled pond can collapse fully and stays observably failed. Negative - a healthy pond loses only its baseline share.

### FP-27 - The ration is a free lever; `plan` strictly dominates

- **Evidence (source-verified):** `over` gives the same growth as `plan` (`under ? 0.5 : 1`, `animal-enterprises.ts:923-927`) but costs 3 health and adds 0.2 stress (`891-906`); `under` halves growth without saving feed. Feed cost does not depend on ration.
- **Fix:** price feed per ration (over costs more and loads oxygen, under costs less) or remove the choice.
- **Regression:** positive - `over` raises feed cost and lowers oxygen while `plan` stays balanced. Negative - the base 100c/fingerling charge posts once.

### FP-28 - Delivered water and shortage are hidden; the shortage remedy is wrong

- **Evidence (source-verified):** `fishPondStatus` hard-codes `waterLPerAcreToday: POND_WATER_L_PER_ACRE_DAY` and `waterLToday: acres*2000` (`animal-enterprises.ts:410-411`) and omits `waterDeliveredLToday`/`waterShortagePct`; `PondObservation` has no such fields (`observe.ts:1730-1764`). `POND_WATER_SHORTAGE` maps to `manage_fish_pond` (`observe-alerts.ts:4485`), which cannot add water.
- **Fix:** publish delivered/shortage in status and point the notice at the water infrastructure tool.
- **Regression:** positive - after a drought Night status shows delivered < demand and the named remedy raises supply. Negative - a caller still cannot raise supply.

### FP-29 - No pond siting, runoff or flood constraint

- **Evidence (source-verified):** `fishPondFieldBuildBlock` checks only occupancy/enterprise use (`animal-enterprises.ts:317-363`); `buildFishPond` never reads `flood_risk`, slope, distance to water or soil. `WATER_SETBACK_MIN_DISTANCE_M` is a spray drift setback (`community.ts:913-952`), not a pond rule.
- **Fix:** add a pond siting gate in `fishPondFieldBuildBlock` using persisted parcel/field truth and a pond-specific setback, and at least an advisory for flood risk.
- **Regression:** positive - a flood-prone or water-adjacent site is refused or penalised with an enabling tool. Negative - a well-drained field still builds.

### FP-30 - Harvest leaves stale stocking stamps, letting a fresh cycle start before day 60

- **Evidence (source-verified):** `harvestFishPond` strips many fields but not `stockedYearIndex`/`stockedDay` (`animal-enterprises.ts:1389-1412`); `pondActionInSeason`'s carry-over branch only checks `stockedYearIndex < yearIndex && day < 60` (`431-441`), so an unstocked pond can be stocked pre-season after a carry-over harvest.
- **Fix:** clear the stocking stamps at harvest or require `fingerlings !== undefined` in the carry-over branch.
- **Regression:** positive - pre-season stocking of an empty pond is refused. Negative - a still-growing carry-over pond can harvest before day 60.

### FP-31 - No aquaculture mass balance; residue and pond provenance are dead state

- **Evidence (source-verified):** `residueLb = round(surviving*0.1)` is written at harvest (`animal-enterprises.ts:1441`) and read only by the finite/non-negative invariant (`invariants-extra.ts:251-253`); `sourcePondId` is written (`1380`) and never read; `assertExpansionState` never checks pond field linkage or reconciles fish in/out.
- **Fix:** add an `assertAquacultureState` mass reconciliation and either a nutrient outlet for residue or delete it; check pond->field and pond->structure linkage.
- **Regression:** positive - a harvest reconciles and a duplicated pond id or negative residue throws. Negative - a pond-free farm is unchanged.

### FP-32 - Stocking cost is never relieved from the ledger; sale has no cost of goods

- **Evidence (source-verified):** stocking debits the `livestock` asset (`animal-enterprises.ts:1242-1245`); harvest posts nothing (`1287-1449`); the sale credits `livestock_sales` and debits cash (`1633-1640`). The fish lot is never recognised in the ledger, so the asset accumulates forever and the margin is overstated on the books.
- **Fix:** at harvest, move the pond's stocked cost from `livestock` to `inventory` (or expense it); at sale, relieve the inventory basis against `livestock_sales`.
- **Regression:** positive - the `livestock` balance for fish returns to zero after the cycle and the sale's gross margin equals cash minus stock cost. Negative - a second pond's balance is independent.

## Low

### FP-33 - Generated fish schemas omit handler arguments and required alternatives

- **Evidence (source-verified):** `manage_fish_pond` reads `points` for repair but `points` is not admitted (`input-schema-fallbacks.json` has no `points` for it), so a provider call with `points` is a validation error; no fish tool is listed in `REQUIRED_TOOL_ARGS` (`tools/registry.ts:491-608`), so empty calls reach domain handlers.
- **Fix:** add `points` to the tool's generated surface and declare the required alternatives (`fieldId`+`acres`, `pondId`+`fingerlings`, `pondId`, `quantityLb`).
- **Regression:** positive - documented calls validate at the boundary. Negative - unknown arguments are still rejected.

### FP-34 - `CARE_TASK_SPECS.pond` has no live caller

- **Evidence (source-verified):** the spec exists (`care.ts:155-161`) but `careForFishPond` never calls `recordCareTask` or reads it.
- **Fix:** route pond care through `recordCareTask(state, pondId, 'pond', clock)` or delete the spec.
- **Regression:** positive - the care ledger records the visit. Negative - a same-day repeat is refused.

### FP-35 - `sell_fish` ignores `lotId` silently and consumes lots in inventory order

- **Evidence (source-verified):** the schema admits `lotId` via common keys, the handler ignores it and filters all fish lots (`animal-enterprises.ts:1546-1559`; registry comment `crop-animal-expansion.ts:668-672`).
- **Fix:** honour a named lot (or reject/echo `lotId`), and return per-lot proceeds.
- **Regression:** positive - a named sale consumes exactly that lot. Negative - an unknown lot id is refused.

### FP-36 - Documentation drift around fish grade and season

- **Evidence (committed-artifact vs source):** `lat.md/livestock-systems.md:135` says grade-C lots are blocked; current source sells them (`food-safety.ts:530-539`, test FP-02). `lat.md/environmental-systems.md:41` says degraded lots are refused. `lat.md/enterprise-economics.md:41` says the aquaculture chain crosses year-end; it is 60-330. The previous audit's FP-06 premise is stale.
- **Fix:** correct the prose; do not change the engine.
- **Regression:** a C-grade fish lot sells at 425c/lb.

### FP-37 - Paid pond actions and forced disposal can drive cash negative

- **Evidence (source-verified):** care/aerate/treat post without a cash check (`animal-enterprises.ts:1489-1493, 581-585, 643-647`); Night mortality disposal posts unconditionally (`1017-1031`). Only `repairFishPond` checks cash (`715-721`).
- **Fix:** gate paid actions on cash (with an enabling tool) or post any shortfall to `accounts_payable` through the existing shortfall helper.
- **Regression:** positive - a cashless farm is refused; negative - a funded farm pays exactly once.

### FP-38 - `advance_aquaculture_night` preview can promise growth the Night will not deliver

- **Evidence (source-verified):** the read-only preview returns `projectedGrowthDays = min(120, growthDays + 1)` for every pond (`crop-animal-expansion.ts:810-842`) regardless of health, ration or water, while the real Night adds 1 only when health >= 50 (0.5 under-fed, 0 if unhealthy) (`animal-enterprises.ts:923-927`).
- **Fix:** project from the same health/ration predicate (or label the preview as an upper bound).
- **Regression:** positive - a health-40 pond previews no growth and gets none. Negative - a healthy plan-fed pond previews and gets +1.

### FP-39 - Generic work orders can still target a pond field

- **Evidence (source-verified):** the pond field is skipped by agronomy and refused by planting/intercropping/perennial/protected-cultivation, but `createOperationWorkOrder` (`tools/registry-work-orders.ts`) never calls `fishPondForField`, so a till/spray/fertilize order can be booked on the pond's field.
- **Fix:** add the pond-field refusal to `createOperationWorkOrder` (or a shared field-use gate).
- **Regression:** positive - a till order on a pond field is refused with `FIELD_UNAVAILABLE` naming `get_fish_pond_status`. Negative - the same order on a normal field is unchanged.

## Re-checked prior findings (not open)

- **FP-01 - resolved.** `pondWaterSupplyL` curtails supply by drought and shares it across ponds; `waterDeliveredLToday`/`waterShortagePct` persist (`animal-enterprises.ts:458-497, 849-959`).
- **FP-06 - does not reproduce.** Grade C is saleable at 0.85; the prior claim is retained only as stale documentation (FP-36).
- **180c/lb fish price - historical.** `fishProvisionalPrice()` resolves the 500c/lb provisional row (`provisional.ts:829-837`).
