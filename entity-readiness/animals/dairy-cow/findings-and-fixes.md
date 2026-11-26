# Findings and fixes — dairy cow

Ranked source-verified findings. No runtime probe was run; all severities are based on code reachability and consequence. “Fix” names the current owner symbol/file (not the stale names sometimes used in design docs).

Severity key: Critical = core-loop blocker / state corruption / harness crash / money mint; High = advertised capability dead, materially misleading, economically exploitable, or major compliance gap; Medium = partial mechanic, hidden state, material agent friction; Low = localized schema/document/helper drift.

---

## DC-01 — Genetic merit never reaches lactation (High)

**Finding (`source-verified`).** `sire-dairy-001` (milk 1200 lb, fat 45 lb, protein 38 lb; `src/farmbench/catalog/data/genetics/genetics.json:5-21`) is consumed by `selectionIndex` (`src/farmbench/engine/livestock-genetics.ts:137-148`) only via `selectMatings` (`:218-250`), which is reached by the advisory `manage_livestock depth action=genetics|mating_plan` (`src/farmbench/tools/livestock/registry-livestock-depth.ts:218-235`, `matingRecommendations :757-782`). That tool returns recommendations and **mutates no state**. It also accepts caller-supplied `epds` (`registry-livestock-depth.ts:799`), so the caller can forge the ranking. Purchased cows get genetics rows with no EPDs (`registry-livestock-sales.ts:1342-1357`). Live milk yield uses the fixed `calibratedPeakYieldKg()` (`src/farmbench/engine/livestock-tick.ts:119`, `:1041`; `livestock-tick-helpers.ts:515-524`), never a genetics EPD. `geneticsBookValueAdjustment` (`livestock-genetics.ts:538-584`) reads the catalog reference but only prices auction/cull premiums (`registry-livestock-depth.ts:294-303`), not production.

**Fix.** Persist purchased-animal EPDs from the catalog `reference_animals` on the genetics row in `buyLivestock` (`registry-livestock-sales.ts:1348`); derive `peakYieldKg` per herd from active genetics EPDs via a new authority in `livestock-genetics.ts` and pass it at `livestock-tick.ts:1041` in place of `CALIBRATED_PEAK_YIELD_KG`; ignore caller `epds` in `parseBreedingCandidates` (`registry-livestock-depth.ts:789-804`) and resolve them from the catalog instead.

- **Positive regression**: buy a dairy herd whose EPDs exceed the reference, advance 60 lactation days, assert daily product units exceed the fixed-peak baseline by the solved merit factor, and that the advantage survives a tick and a year boundary.
- **Negative regression**: a caller sending `epds:{milk_lb:99999}` to `genetics`/`mating_plan` leaves recommendations and later yield unchanged.

---

## DC-02 — Daily chores bypass labour binding and wage charging (High)

**Finding (`source-verified`).** `CARE_TASK_SPECS` (`src/farmbench/engine/care.ts:48-117`) exposes feed, water, bedding, clean, vaccinate, deworm, foot_trim, shear, inspect, vet, dispose — **no milking, breeding or tank-check chore**. `WORK_ORDER_OPERATIONS` (`src/farmbench/engine/scheduler/work-orders.ts:16-39`) has no livestock operation. `collect` (`src/farmbench/tools/livestock/registry-livestock.ts:665-1001`) requires a parlor/robot but binds no worker; `husbandry_task` (`src/farmbench/tools/registry/animal-care.ts:219-289`) pays only `spec.costCents`, which is 0 for feed/water/bedding/inspect. Milking frequency 2 vs 3 (`registry-livestock-husbandry.ts:905-935`) changes mastitis hazard (0.004 vs 0.008 at `livestock-tick.ts:701`) and yield 1.15x, but **changes no labour cost**. This contradicts `lat.md/scheduler.md:3-11` (“many livestock chores still mutate herd state directly without a capacity cost”).

**Fix.** Add `milking`, `tank_check` and `breeding` entries to `CARE_TASK_SPECS` with hours and a wage account; route `collect` and `manage_dairy` through a bound care/work-order path in `animal-care.ts` that checks qualified worker capacity via `capacityResourcesForState`; charge `hours × wage` once per completed chore and leave a queued order with `activate_work_order` when capacity is unavailable.

- **Positive regression**: with one hired hand, a 3x-milking day posts one wage debit and consumes more crew hours than a 2x day; `get_action_capacity` drops accordingly.
- **Negative regression**: with no available hand, `collect` returns a `queued`/`PREREQUISITE` result naming `hire_worker`/`activate_work_order`, leaves no unbacked wage posting, and retries only after capacity exists.

---

## DC-03 — Positive antibiotic screen rejection is unwired (High)

**Finding (`source-verified`).** `milkSettlementMultiplier` accepts `antibioticScreenPositive` (`src/farmbench/engine/dairy-operations.ts:545-588`), and `sccPriceAdjustmentCentsPerCwt` rejects on it (`calibrated-livestock.ts:191-206`). But the only live callers — `milkComponentPricing` at collect (`registry-livestock.ts:889-892`) and sale (`registry-livestock-sales.ts:732-743`) — pass only fat, protein and SCC. No tool writes a screen result. The advertised “positive screen rejects the milk” therefore never fires; the only rejection is SCC ≥750k, which is preempted by the earlier `milkAndBlock` SCC>400 dump (`registry-livestock.ts:842`, `registry-livestock-sales.ts:585`).

**Fix.** Add a persisted `antibioticScreenPositive` (or lot assay) seam written by a milk-screen action in `animal-care.ts`/`registry-livestock-followups.ts`, and pass it into `milkComponentPricing` → `milkSettlementMultiplier` at both collect (`registry-livestock.ts:889`) and sale (`registry-livestock-sales.ts:732`).

- **Positive regression**: after a positive screen, `collect milk` and `sell_product milk` both return a rejection and post no saleable lot or receivable.
- **Negative regression**: a negative screen leaves settlement unchanged; a caller-supplied `antibioticScreenPositive:false` cannot clear a persisted positive hold.

---

## DC-04 — Dairy-specific 14-day HPAI milk hold is an unwired constant (High)

**Finding (`source-verified`).** `CALIBRATED_DISEASE_RESPONSE.dairyHpai` publishes `isolationRequired:true, milkHoldDays:14` (`src/farmbench/engine/calibrated-livestock.ts:388-393`). The only consumer of that object is `asfSwine.traceBackLockDays` in `livestock-reportable.ts:80`; `dairyHpai` is never read. `HERD_PATHOGENS` (`livestock-disease.ts:12-19`) contains no HPAI pathogen, so natural dairy HPAI cannot occur. An agent can report `high_path_ai` (`REPORTABLE_PATHOGENS`, `livestock-reportable.ts:17-31`) and gets a **30-day** standstill via `reportDiseaseFollowup` (`registry-livestock-followups.ts:366-435`), not a 14-day milk hold. A generic infection sets `daysRemaining:14` quarantine (`livestock-disease.ts:200-206`), which does block all sales through `livestockSaleGate` QUARANTINE_BLOCK (`livestock-sale-gate.ts:281-290`), but that is a generic quarantine, not the advertised dairy hold.

**Fix.** Wire `CALIBRATED_DISEASE_RESPONSE.dairyHpai.milkHoldDays` into the milk-specific gate in `livestockProductGateBlock` (`registry-livestock-sales.ts:214-255`) and `collectLivestock` (`registry-livestock.ts:787`), writing a persisted `milkHoldUntilTick` on the dairy herd; add a dairy HPAI pathogen to `HERD_PATHOGENS` and publish the hold in `get_dairy_status`.

- **Positive regression**: a dairy HPAI event or report writes a 14-tick milk hold; milk collect/sale reject with a named code while cow sales follow the separate standstill; the hold survives ticks and clears exactly after 14 days.
- **Negative regression**: a non-dairy herd or an unrelated pathogen leaves the milk hold absent; a caller cannot shorten the hold by passing `milkHoldDays`.

---

## DC-05 — TMR component omissions cut yield but not health (Medium)

**Finding (`source-verified`).** `evaluateRation` (`src/farmbench/engine/livestock-ration.ts:179-231`) returns only an `outputMultiplier` (0.75 substitute-only, 0.5 none). `herdDiscipline` (`src/farmbench/engine/livestock-husbandry.ts:202-215`) applies it to `yieldMultiplier`/`gainMultiplier` for dairy but never to `healthPenalty`. Health penalties come only from mouldy/abrupt-switch hazards (`livestock-ration.ts:261-...`) and winter bedding (`livestock-husbandry.ts:400-403`). The spec requires missing TMR components to cut **both** yield and health.

**Fix.** In `herdDiscipline` (`livestock-husbandry.ts:204-215`), add `healthPenalty += (1 - completeness.outputMultiplier) * DAIRY_TMR_HEALTH_PENALTY_MAX` when `speciesId === 'dairy_cow' && !completeness.complete`; publish the missing components in the herd alert.

- **Positive regression**: feed only hay+silage to a dairy herd for one night; next-tick yield drops by the 0.75 multiplier **and** `healthPct` drops by the published penalty; `get_herd_status` names both missing lines.
- **Negative regression**: a complete four-component TMR (or `tmr-ration`) leaves health unchanged and yield at baseline.

---

## DC-06 — Housing selection and the 6-head minimum are not enforceable through the tool surface (Medium)

**Finding (`source-verified`).** `buyLivestock` accepts `housingId` in its handler (`src/farmbench/tools/livestock/registry-livestock-sales.ts:1160-1173`) but the generated fallback schema for `buy_livestock` omits `housingId`: the per-tool key set (`src/farmbench/tools/input-schema-fallbacks.ts:14`, `fallbackArgKeysFor :574-590`, `COMMON_TOOL_ARG_KEYS :422-449`) contains `species/speciesId/head/headCount/housing` but not `housingId`, and `TOOL_ARG_ALIASES` (`src/farmbench/tools/registry-types.ts:206-269`) has no `housing`→`housingId` alias. `validateToolArgs` (`src/farmbench/runner/tool-validation.ts:39-71`) enforces a closed schema, so `housingId` is rejected. The catalog `units:"6-40"` (`animals.json:115`) is descriptive; the handler checks only `head > 0` (`registry-livestock-sales.ts:1137`) and the 40-head ceiling (`:1156-1191`). `HERD_HOUSING_CAPS` and `HERD_CAPACITY_CAPS` both set dairy=40 (`livestock-constants.ts:14`, `registry-livestock-sales.ts:1051`).

**Fix.** Add `housingId` to `COMMON_TOOL_ARG_KEYS` (or the `buy_livestock` per-tool set) and to `TOOL_ARG_ALIASES`; validate a minimum of 6 for `dairy_cow` in `buyLivestock`; keep the duplicated caps in sync via a shared test.

- **Positive regression**: `buy_livestock {speciesId:'dairy_cow', head:6, housingId:'<freestall>'}` passes validation, binds the facility, and `get_herd_status` shows the assigned housing.
- **Negative regression**: `head=5` and `head=41` (or a facility over capacity) both return validation/housing-cap errors and post no ledger entry.

---

## DC-07 — Cooling/shade relief does not recover dairy intake or yield (Medium)

**Finding (`source-verified`).** `mitigateThermalLoad` (`src/farmbench/engine/livestock-ration.ts:747-769`) reduces thermal health/mortality from persisted `herd.shelterKind` and is called in the tick (`livestock-tick.ts:203`). But `heatIntakeFactor` is applied separately in `herdDiscipline` (`livestock-husbandry.ts:410-427`) and grants shelter relief only to shorn sheep (`:412-419`); dairy heat intake stays depressed at 0.7–0.95×. So a cooling intervention mutates state and reduces death/health loss but does **not** restore milk.

**Fix.** Extend `herdDiscipline` heat branch to consult `shelterThermalRelief(herd.shelterKind)` for dairy (barn/shed heat factor) before multiplying `yieldMultiplier`; publish the recovered intake in the observation.

- **Positive regression**: at 36 °C, a dairy herd moved to `shelterKind:'barn'` shows higher next-tick product units than an open herd at the same temperature, with no extra mortality.
- **Negative regression**: `shelterKind:'open'` keeps the documented 0.85× intake factor; an unknown shelter kind does not throw.

---

## DC-09 — `get_livestock_guide` does not exist (Medium)

**Finding (`source-verified`).** No tool named `get_livestock_guide` is registered anywhere in `src/farmbench/tools` (grep: no matches). Lactation, SCC, milk components, tank temperature, mastitis, breeding and thermal state are published by `get_herd_status` (`src/farmbench/tools/registry/foundation.ts:100`, fields at `:363-486`) and `manage_dairy action=get_dairy_status` (`animal-care.ts:1337`); forecast is published by the weather tools, not a guide.

**Fix.** Either register a `get_livestock_guide` read tool in `src/farmbench/tools/livestock/livestock.ts` that projects the ration/forecast/cycle contract from the catalog and live forecast, or correct the design doc and tool descriptions to name `get_herd_status` + `get_dairy_status` as the canonical reads.

- **Positive regression**: an agent can discover the dairy cycle, TMR components and prerequisites from a single provider-visible read tool before buying.
- **Negative regression**: the removed/renamed tool is absent from `providerVisibleTools()` and no `@lat:` or enabling-tool hint points to a non-existent name.

---

## DC-12 — Milk grade and components are not persisted on the lot (Medium)

**Finding (`source-verified`).** `collect` computes `milkPricing` and `milkGrade(...).grade` and returns them in tool data (`src/farmbench/tools/livestock/registry-livestock.ts:884-893`, `:979-993`), but the persisted inventory lot (`:916-964`) contains only `id/productId/quantity/unit/valueCents/origin`. `sellLivestockProduct` recomputes grade/components from the **current herd state** at sale (`registry-livestock-sales.ts:717-743`), not from the lot. Truth is state-derived (so no caller forgery), but the advertised “premium/standard/utility grades are persisted on the lot” is false.

**Fix.** Extend the lot record in `collectLivestock` (`registry-livestock.ts:953-964`) with persisted `milkFatPct`, `milkProteinPct`, `scc`, `grade` and `netPriceMultiplier`; have `sellLivestockProduct` consume those lot fields via a single authority and ignore caller overrides.

- **Positive regression**: a premium lot collected on day *t* still settles as premium after herd SCC rises by day *t+5*.
- **Negative regression**: a caller-supplied `grade:'premium'` or `milkFatPct:9` cannot upgrade a utility lot.

---

## DC-13 — No dairy-specific fixed-seed 365-day economic proof (Medium)

**Finding (`committed-artifact` + `source-verified`).** The published reference (`README.md:3-5,48`; `CHANGELOG.md:3-9`) is a **scripted crop-and-layer** driver with seed 3 profitable and seeds 1–2 unprofitable; its counterfactual lenses are generic proxies. No dairy lifecycle driver or dairy NAV line appears in the reference artifacts, and scoring treats the herd through a single `livestock` bucket plus a head/health delta (`src/farmbench/engine/scoring.ts:387-394`, `:469-488`). One cannot infer cow profitability from those figures.

**Fix.** Add a dairy-specific fixed-seed lifecycle driver (buy ≤40 head, set 2x milking, complete TMR, parlor, cool tank, breed/dry-off, milk/cull/calf/manure sales) and publish paired NAV/cash deltas in the reference artifact with a bidirectional profitability check.

- **Positive regression**: at a stated fixed seed and ruleset, the dairy driver reaches terminal state with a recomputed profit agreeing with the published flag.
- **Negative regression**: a seed that cannot buy a parlor or feed a complete TMR reports a specific failure class, not a silent neutral score.

---

## DC-08 — Stale source-symbol references in the prompt/design map (Low)

**Finding (`source-verified`).** `src/farmbench/engine/livestock-milk.ts` does not exist; `woodLactationCurve`, `saleBlockedReason` and `ANIMAL_IDS` are not exported symbols. Current owners are `calibrated-livestock.ts#woodLactationYieldLbPerDay` (`calibrated-livestock.ts:143`), `dairy-operations.ts#milkAndBlock` block reasons (`dairy-operations.ts:32-38,392-446`), and `catalog/schemas.ts#AnimalDefinitionSchema/#AnimalCatalogSchema` (`schemas.ts:275,295`). No runtime behaviour depends on the stale names.

**Fix.** Update `lat.md/livestock.md` and any audit prompt templates to cite current owners; add re-exports only if backward compatibility is required.

- **Positive regression**: every cited `[[src/...#symbol]]` resolves under `lat check`.
- **Negative regression**: no duplicate alias registration is introduced by the fix.

---

## DC-10 — `cullClassForHerd` is advisory-only (Low)

**Finding (`source-verified`).** `cullClassForHerd` (`src/farmbench/engine/livestock-cohorts.ts:1256`) is consumed by `get_herd_status`/observe-views (`engine/observe-views.ts:577`, `registry-livestock.ts:1337`) only as advice. `cull_livestock` (`animal-care.ts:629-764`) applies `livestockSaleGate` and state-derived prices but does not consult the cull class. This is acceptable as an advisory seam, but the advertised “classifies cows for cull” is not a production gate.

**Fix.** Either consume `cullClassForHerd` in `cull_livestock` to publish the recommended class and a warning when culling a productive cow, or label it explicitly advisory in the tool description.

- **Positive regression**: culling a high-production cow returns a `cullClass` advisory in tool data; an emergency cull still succeeds.
- **Negative regression**: the advisory cannot block a `depopulate` order under a reportable-disease standstill.

---

## DC-11 — Duplicated housing-capacity constants (Low)

**Finding (`source-verified`).** `HERD_HOUSING_CAPS` (`src/farmbench/engine/livestock-constants.ts:7-15`) and `HERD_CAPACITY_CAPS` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:1044-1052`) both set dairy=40. The duplication is documented as intentional to keep the engine/tools architecture boundary (`livestock-constants.ts:3-6`), so this is a drift risk, not a live defect.

**Fix.** Add a cross-module invariant test asserting the two maps agree for every species; keep them duplicated to avoid an import cycle.

- **Positive regression**: changing one map without the other fails the check chain.
- **Negative regression**: no runtime import cycle is introduced.
