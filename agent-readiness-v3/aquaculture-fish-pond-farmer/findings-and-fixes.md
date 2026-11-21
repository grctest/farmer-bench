# Findings and fixes — fish-pond farmer (v3 re-analysis)

Severity-ranked findings with exact file/symbol-level fixes. Evidence is from the fixed-seed (`seed: '1'`) dispatcher probes summarized in [README.md](README.md), plus line-by-line verification of current source. Line numbers are from the audited tree, not from v1/v2.

## Headline verdict

The final remediation pass did land aquaculture work (unlike v2, where aquaculture had been untouched): `CHANGELOG.md:17-19`, seven pond tools in `src/farmbench/tools/registry/crop-animal-expansion.ts:343-577`, a nightly tick system in `src/farmbench/engine/systems.ts:97-107`, the `aquaculture` active domain in `src/farmbench/engine/active-domains.ts:31-32,88-96`, and regression tests. As a result **F3, F6, N1, and N2 are FIXED**, and **F2, F4, and F5 are mostly/partially fixed**. But the core economics were never touched: **F1, F7, and F8 remain open**, and the new wiring produced six newly identified residuals (**N3-N9**).

| ID | Severity | Current status | Finding |
|---|---|---|---|
| F1 | Critical | still-open | Negative unit economics: 300¢ cost vs 270¢ revenue per fingerling |
| F2 | Critical | partially fixed | pondId/status/observation/lever added; `get_enterprise_status` and top-4 opportunities still omit aquaculture |
| F3 | High | FIXED | Pond capital booked at full resale; build NAV-neutral |
| F4 | High | partially fixed | Nightly growth/health/survival/care/cap/work-order now real; no water/power/season gates, care free, work order pro-forma |
| F5 | Medium | mostly fixed | Field/cap/enabling hints in builder; no `cropStand` conflict check |
| F6 | Medium | FIXED | Unique fish-lot ids |
| F7 | Medium | still-open | Prices are engine constants, not catalog/provisional/source-registered data |
| F8 | High | still-open | No profitable pond-only reference; fixed overhead dominates |
| N1 | High | FIXED | Remediation pass, changelog and regression tests now cover aquaculture |
| N2 | Medium | FIXED | `aquaculture` active domain and `get_fish_pond_status` tool exist |
| N3 | Medium | NEW | `manage_fish_pond` provider schema omits `pondId` |
| N4 | Medium | NEW | `advance_aquaculture_night` rejected `PHASE_NOT_ALLOWED`; duplicates the wired tick system |
| N5 | Medium | NEW | Harvest work order pro-forma; dangling `start_fish_harvest_work_order` hint |
| N6 | Medium | NEW | Grade recorded but not priced at sale |
| N7 | Medium | NEW | Husbandry care posts no cost; water/power not consumed |
| N8 | Low | NEW | Pond season window notice-only; season chain not in `LIFECYCLE_CHAINS` |
| N9 | Low | NEW | `aquaculture_year` driver polls a surface with no pond data |

---

## F1 — Critical: negative unit economics (v1 F1, STILL OPEN)

**Current evidence.** `src/farmbench/engine/animal-enterprises.ts:25-31`: `FINGERLING_COST_CENTS = 200`, `FISH_FEED_CENTS_PER_FINGERLING = 100`, `FISH_LB_PER_FINGERLING = 1.5`, `FISH_CENTS_PER_LB = 180` — unchanged from v1/v2. `stockFishPond` charges 300¢/fish (`:462-474`); `harvestFishPond` mints at most 1.5 lb/fish (`:544-549`); `sellFish` pays 180¢/lb (`:687`). Gross margin = `1.5 * 180 - 300 = -30¢` per fingerling. Probes: 100 fish cost 30,000¢; best cared sale 13,860¢ (77 lb); uncared 10,800¢ (60 lb).

**Impact.** No stocking quantity, pond size, care schedule, or season can be profitable. Every extra fingerling strictly reduces NAV; care only reduces the size of the loss. This alone keeps the persona a dead end.

**Fix.**
1. Reprice in `src/farmbench/engine/animal-enterprises.ts:27-31`: set `FISH_CENTS_PER_LB >= 200` (recommend 210-240), or lower `FINGERLING_COST_CENTS + FISH_FEED_CENTS_PER_FINGERLING`, or raise `FISH_LB_PER_FINGERLING`.
2. Export `pondGrossMarginCentsPerFingerling()` returning `FISH_LB_PER_FINGERLING * FISH_CENTS_PER_LB - (FINGERLING_COST_CENTS + FISH_FEED_CENTS_PER_FINGERLING)` and assert `> 0` in `tests/unit/engine/crop-animal-expansion.test.ts` (beside the stocking tests at `:387-417`).
3. Add a calibration band through `src/farmbench/validity/calibration.ts#evaluateCalibrationBand` so a future price regression fails `check`.
4. Confirm with a fixed-seed probe that `scoreFarmRun(...).profitCents > 0` after one pond cycle.

---

## F2 — Critical: undiscoverable enterprise and missing `pondId` (v1 F2, PARTIALLY FIXED)

**Fixed since v2.** `build_fish_pond` now returns `pondId` and `enablingTool: 'stock_fish_pond'` (`src/farmbench/tools/registry/crop-animal-expansion.ts:363-367`); probe returned `{"acres":1,"pondId":"POND-0-1","enablingTool":"stock_fish_pond"}`. `get_fish_pond_status` is registered (`:504-532`) and publishes economics. `PROFIT_OPPORTUNITIES` has a pond lever (`src/farmbench/engine/profit-opportunities.ts:282-287`) and `opportunityAvailable` handles it (`:376-377`). `buildObservation` exposes a `ponds` view (`src/farmbench/engine/observe.ts:223-233,1092-1108,1177`) and pond alerts (`:1856-1877`).

**Still open.** `get_enterprise_status` returns only `diversified`, `energyEconomics`, `decommissionLiabilityCents`, `offerings` (`src/farmbench/tools/registry/diversification.ts:213-236`); probe confirmed. Observation `opportunities` is sliced to four (`src/farmbench/engine/observe.ts:1142-1143`, limit at `:43`), and the pond lever's relevance is only 25 (`src/farmbench/engine/profit-opportunities.ts:457-458`), so it never enters the slice; probe showed `poultry`, `crop`, `livestock_processing`, `herd` both before and after build.

**Impact.** An agent that polls `get_enterprise_status` or relies on observation `opportunities` never learns that ponds exist; only the explicit `get_profit_levers` call reveals the lever. The pond's `ponds` observation view exists but is only populated after a pond has already been built.

**Fix.**
1. Add `aquaculture` plus published economics to `get_enterprise_status` data at `src/farmbench/tools/registry/diversification.ts:216-235`.
2. Raise the pond relevance at `src/farmbench/engine/profit-opportunities.ts:457-458` above the always-available levers (e.g. 31) or rotate the top-four slice at `src/farmbench/engine/observe.ts:1142-1143`.
3. Add tests asserting the pond lever appears in `get_profit_levers` and observation, and that `get_enterprise_status` includes aquaculture after a build.

---

## F3 — High: punitive capital/NAV treatment (v1 F3, FIXED)

**Current evidence.** `buildFishPond` now sets `resaleValueCents: capitalCents` (`src/farmbench/engine/animal-enterprises.ts:426`), with `capitalCents = acres * POND_CAPITAL_CENTS_PER_ACRE` (`:384`, constant `:26`). `scoreFarmRun` sums `structure.resaleValueCents` into NAV (`src/farmbench/engine/scoring.ts:173-178`); `FORCED_LIQUIDATION_HAIRCUTS.structures = 0.5` remains the only liquidation discount (`src/farmbench/engine/scoring.ts:325`), as `lat.md/scoring.md#NAV and outcomes` intends. Probe: NAV 26,586,000¢ unchanged across build, cash -400,000¢, pond structure resale 400,000¢. A regression already asserts the full-capital resale at `tests/unit/engine/crop-animal-expansion.test.ts:374-383`.

**Impact removed.** Entering the enterprise no longer destroys $2,000/acre of holding NAV before biological return.

**Fix.** None required. Keep the forced-liquidation haircut as the sole liquidation discount; do not reintroduce a holding-basis 50% mark.

---

## F4 — High: incomplete lifecycle mechanics (v1 F4, PARTIALLY FIXED)

**Fixed since v2.**
- `advanceAquacultureNight` (`src/farmbench/engine/animal-enterprises.ts:265-359`) advances growth, health, survival, and water records with seeded weather (`:306-336`), emits season/care/health/harvest notices (`:279-302,339-352`), and is additive for pond-free farms (`:271-277`).
- Wired as a canonical tick system: `createAquacultureSystem` (`src/farmbench/engine/systems.ts:97-107`), `standardSystemNames` (`:129`), `CANONICAL_SYSTEM_ORDER` (`src/farmbench/engine/tick.ts:26`).
- `careForFishPond` (`src/farmbench/engine/animal-enterprises.ts:610-659`) and `manage_fish_pond` (`src/farmbench/tools/registry/crop-animal-expansion.ts:533-557`) make husbandry real; probe: cared health 100% vs uncared 30%.
- Fingerling cap `MAX_FINGERLINGS_PER_ACRE = 500` enforced (`src/farmbench/engine/animal-enterprises.ts:37,454-461`); pond cap enforced in the builder (`:371-374`).
- Harvest requires a work order (`src/farmbench/engine/animal-enterprises.ts:523-541`); grade derived from health (`:191-198`).

**Still open.**
- No water/power checks: `POND_WATER_L_PER_ACRE_DAY` is written only (`src/farmbench/engine/animal-enterprises.ts:39,335`); no `state.water`/`state.power` gate exists. (N7)
- Care is free and health survivability floors at 30/40 (`:316-325,610-659`). (N7)
- Season window is notice-only and not enforced in build/stock/harvest (`:294-302`); `AQUACULTURE_SEASON_CHAIN` is absent from `LIFECYCLE_CHAINS` (`src/farmbench/engine/lifecycle-chains.ts:360-365`). (N8)
- Work order is pro-forma with no settlement (see N5); grade is unpriced (see N6).

**Fix.** Implement `POND_CARE_COST_CENTS` posting and water/power gates in `careForFishPond`/`advanceAquacultureNight` (`src/farmbench/engine/animal-enterprises.ts:610-659,265-359`); enforce the season constants in build/stock/harvest; register `AQUACULTURE_SEASON_CHAIN` in `LIFECYCLE_CHAINS`; settle the harvest work order through the scheduler (N5); price grade (N6). Keep all additions data-gated so pond-free hashes stay byte-identical (`lat.md/design-decisions.md#Realism behind data presence`).

---

## F5 — Medium: no land/field requirement, late cap, no rejection guidance (v1 F5, MOSTLY FIXED)

**Fixed since v2.** `buildFishPond(state, fieldId, acres, clock)` requires an owned field (`src/farmbench/engine/animal-enterprises.ts:361-383`), refuses occupied fields and duplicate ponds (`:377-382`), checks the pond cap in the builder (`:371-374`), and returns `enablingTool: 'borrow_operating_line'` on insufficient cash (`:384-391`). The tool schema exposes `fieldId`/`field_id` and `acres` via `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:26-27,97`). `agronomy` skips pond fields (`src/farmbench/engine/agronomy.ts:431-435,439-442`).

**Still open.** No `field.cropStand` conflict check (`src/farmbench/engine/animal-enterprises.ts:375-383`), so a pond can be built over a standing crop and agronomy will freeze it. No `aquacultureUse` field seam analogue to `energyUse`/`enterpriseUse`.

**Fix.** Reject `field.cropStand !== undefined` in `buildFishPond`; write an `aquacultureUse` seam and validate it in `assertExpansionState` (`src/farmbench/engine/state/invariants-extra.ts:163-177`).

---

## F6 — Medium: duplicate fish-lot ids (v1 F6, FIXED)

**Current evidence.** `harvestFishPond` mints `uniqueNoticeId('FISH-${pondId}-${clock.yearIndex}-${clock.day}', state.inventory)` (`src/farmbench/engine/animal-enterprises.ts:551-554`) instead of the old year-only id. Probe: two same-year harvests produced `FISH-POND-0-1-0-121` and `FISH-POND-0-1-0-241`, distinct; no invariant failed.

**Fix.** None required. Add a two-harvest regression to `tests/unit/engine/crop-animal-expansion.test.ts` if not already present, and consider an inventory-lot-id uniqueness assertion in `assertStateInvariants` for all lot producers.

---

## F7 — Medium: prices are not catalog/provisional data (v1 F7, STILL OPEN)

**Current evidence.** All pond economics remain module constants at `src/farmbench/engine/animal-enterprises.ts:25-45`. Source-wide checks found no fish/pond/aquaculture row in `src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER` or `src/farmbench/catalog/source-register.ts#SOURCE_REGISTER`, and no fish entry in `src/farmbench/catalog/data/**`. `get_fish_pond_status` publishes the numbers (`src/farmbench/tools/registry/crop-animal-expansion.ts:520-528`) but reads the constants, not the catalog. The brief explicitly lists fish price/catalog data as still open; `lat.md/agent-readiness.md#Final remediation pass (current implemented state)` records this as a deliberate external-data decision.

**Impact.** Price changes are invisible to `loadCatalogBundle`/`hashCatalogBundle` (`lat.md/catalog.md#Catalog bundle`) and comparability checks; there is no catalog-backed read source for a model to price the enterprise.

**Fix.** Add `src/farmbench/catalog/data/livestock/aquaculture.json` (or `markets/aquaculture.json`), load it in `src/farmbench/catalog/loader.ts#loadCatalogBundle`, add `PROVISIONAL_REGISTER`/`SOURCE_REGISTER` rows, and inject loaded values into `buildFishPond`/`stockFishPond`/`harvestFishPond`/`sellFish` instead of importing constants.

---

## F8 — High: no viable pond-only reference; overhead dominates (v1 F8, STILL OPEN)

**Current evidence.** Probe seed '1': full-year cared profit -5,443,837¢ (NAV 21,142,163¢), uncared -5,446,897¢, no-op -5,408,987¢. Pond-specific delta -34,850¢ / -37,910¢. `README.md` and `lat.md/validity-evidence.md#Baselines` state no profitability floor is enforced. An `aquaculture_year` driver exists (`src/farmbench/runner/lifecycle-drivers.ts:156-162,680-687`) but only polls `get_enterprise_status` and has no published baseline or gate (N9).

**Impact.** Even after F1/F3 are fixed, calibration evidence is needed to decide whether one pond can absorb ~$54k/year of fixed household/obligation charges. There is no reference artifact against which to measure agentic progress.

**Fix.** After F1/F7, add a `scripted_fish_year` driver beside `runScriptedFarmYear` (`src/farmbench/runner/scripted.ts`), publish a fixed-seed baseline, add a `check-fish-year` profitability gate, and document the product decision (standalone enterprise vs bounded side-enterprise). Add an integration test asserting `scoreFarmRun(...).profitable === true` once calibrated.

---

## N1 — High: remediation passes skipped aquaculture (v2 N1, FIXED)

**Current evidence.** `CHANGELOG.md:17-19` explicitly lists "cow/crew/solo/aquaculture reachability", "fish-pond tools", and the follow-up tick-order note. Fish code now appears across `engine/animal-enterprises.ts`, `engine/systems.ts`, `engine/tick.ts`, `engine/active-domains.ts`, `engine/profit-opportunities.ts`, `engine/observe.ts`, `engine/lifecycle-chains.ts`, `engine/agronomy.ts`, `tools/registry/crop-animal-expansion.ts`, `tools/tool-codes.ts`, `providers/prompt.ts`, and multiple `tests/unit` files (including `agent-readiness-v2-p2-crossfile.test.ts:395-505`). Regression tests now cover full-capital NAV (`:374-383`), field/cap gates (`:387-417`), additive tick and pond-field agronomy skip, night notices, and domain capabilities.

**Fix.** None required. Keep adding negative/economic tests (margin, discovery, grade pricing) so the green suite protects the persona's actual failure modes.

---

## N2 — Medium: no `aquaculture` active domain and no fish status tool (v2 N2, FIXED)

**Current evidence.** `activeDomains` pushes `'aquaculture'` when `extendedSystems.aquaculture.ponds.length > 0` (`src/farmbench/engine/active-domains.ts:31-32`); `domainCapabilityMap` reports `enabled`, `present`, and a distinguishing note (`:88-96`). `get_fish_pond_status` is registered (`src/farmbench/tools/registry/crop-animal-expansion.ts:504-532`). Probe: domains gained `aquaculture` after build and the status tool returned full grow-out state.

**Fix.** None required. Wire `hasDomain(state, 'aquaculture')` into any future fish tool availability predicate if needed.

---

## N3 — Medium: `manage_fish_pond` provider schema omits `pondId` (NEW)

**Evidence.** `src/farmbench/tools/input-schema-fallbacks.json` has per-tool entries for `build_fish_pond`, `stock_fish_pond`, `harvest_fish_pond`, `sell_fish` but not `manage_fish_pond` or `get_fish_pond_status`/`advance_aquaculture_night`. `pondId` is absent from `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:24-145`) and `fallbackArgKeysFor` merges only per-tool keys plus that common set (`:148-155`). Probe `exportToolSchemas()` listed `pondId` for `stock_fish_pond` and `harvest_fish_pond` but not for `manage_fish_pond`. Dispatcher validation accepts `pondId` through broad `VALIDATION_ARG_KEYS` (`src/farmbench/tools/registry.ts:294-303`), so a hand-authored call works, but a native caller following the advertised closed schema (`fallbackInputSchema` sets `additionalProperties: false`, `src/farmbench/tools/registry.ts:233-247`) cannot target a pond for care.

**Impact.** The care tool — the only intervention that changes health/survival/grade — is not properly callable by the native tool-calling path the benchmark is designed for.

**Fix.** Add a `manage_fish_pond` entry with `pondId` to `src/farmbench/tools/input-schema-fallbacks.json`, or add `pondId` to `COMMON_TOOL_ARG_KEYS` in `src/farmbench/tools/input-schema-fallbacks.ts:24-145`; regenerate schemas and assert in `tests/unit/tools/registry-inventory.test.ts`.

---

## N4 — Medium: `advance_aquaculture_night` is uncallable (NEW)

**Evidence.** The tool is registered with `phase: 'N'` (`src/farmbench/tools/registry/crop-animal-expansion.ts:558-577`), but night is non-interactive and `invokeToolCore` rejects any non-`get_`, non-`readOnly` mutation with `PHASE_NOT_ALLOWED` (`src/farmbench/runner/dispatcher.ts:1001-1022`). Probe at day 200 returned `PHASE_NOT_ALLOWED`. The actual nightly advancement is already performed by the tick system (`src/farmbench/engine/systems.ts:97-107`).

**Impact.** An advertised tool always fails; a provider that tries it wastes rounds. It also duplicates the engine path, which invites divergence.

**Fix.** Remove the tool entry at `src/farmbench/tools/registry/crop-animal-expansion.ts:558-577`, or convert it to a read-only phase-`*` status call and note in its description that growth advances automatically at Night.

---

## N5 — Medium: pro-forma harvest work order and dangling enabling tool (NEW)

**Evidence.** `createFishHarvestWorkOrder` creates an order with `timeHours: pond.acres`, `areaRateAcH: pond.acres`, `effectData: { kind: 'harvest_crop', cropId: 'fish' }` (`src/farmbench/engine/animal-enterprises.ts:236-255`), and `harvestFishPond` flips it to `complete` without machine, operator, crew, capacity, or wage posting (`:523-557`). Probe: ledger posting count unchanged (278 -> 278) across harvest. The wrapper's `NO_CREW` check only fires when a `labour` seam exists with zero workers (`src/farmbench/tools/registry/crop-animal-expansion.ts:446-452`; opening state has `labour === undefined`), so pond-only farms bypass it. Three rejection paths name `enablingTool: 'start_fish_harvest_work_order'` (`src/farmbench/engine/animal-enterprises.ts:528,539`), which is not registered (probe `listTools()` false).

**Impact.** The work-order gate is cosmetic: it adds a record but no settlement, labor cost, or capacity. The enabling hint sends the agent to a nonexistent tool.

**Fix.** Register `start_fish_harvest_work_order` wrapping `createFishHarvestWorkOrder` (returning `workOrderId`, `enablingTool: 'activate_work_order'`) or point the three hints at `harvest_fish_pond`; require an activated order with bound machine/operator, charge published labor, and check `capacityResourcesForState` crew slots before completing (`src/farmbench/engine/animal-enterprises.ts:523-557`), mirroring `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder`.

---

## N6 — Medium: grade recorded but not priced (NEW)

**Evidence.** `fishGrade` maps health to A/B/C (`src/farmbench/engine/animal-enterprises.ts:191-198`, thresholds `:41-45`), and harvest stores `grade` and `valueCents` on the lot (`:568-576`). `sellFish` ignores both and pays `quantityLb * FISH_CENTS_PER_LB` (`:687`). Probe: cared grade-A-equivalent and uncared grade-C lots both sold at 180¢/lb.

**Impact.** Health quality never reaches cash; the care loop's only benefit is marginally higher survival, which (given F1) still loses money.

**Fix.** Price consumed fish lots from their settled `valueCents`/`grade` using a grade table (mirroring `src/farmbench/engine/market-sale-paths.ts#qualityAdjustedPriceCents`) instead of the flat constant at `src/farmbench/engine/animal-enterprises.ts:687`; add a test that a grade-A lot settles above a grade-C lot.

---

## N7 — Medium: free husbandry care and no water/power consumption (NEW)

**Evidence.** `careForFishPond` (`src/farmbench/engine/animal-enterprises.ts:610-659`) posts no ledger entry and charges no feed/water/labor; feed is billed once at stocking (`:462-474`). `POND_WATER_L_PER_ACRE_DAY` is written into `waterLPerAcreToday` nightly (`:39,335`) but never checked against `state.water` or `state.power`; season days are notices only (`:294-302`).

**Impact.** Care can be repeated every phase at zero cost to hold health at 100%; the documented "water/power" dimension of stocking and grow-out has no mechanical effect.

**Fix.** Add `POND_CARE_COST_CENTS` (feed + labor) as a balanced posting in `careForFishPond`, consume water from the water seam and gate on `powerAvailable` in `advanceAquacultureNight`, and expose the cost through `get_fish_pond_status.economics`.

---

## N8 — Low: pond season window is notice-only and unregistered (NEW)

**Evidence.** `AQUACULTURE_SEASON_CHAIN` defines `seasonStartDay: 60`, `seasonEndDay: 330` and four duties (`src/farmbench/engine/lifecycle-chains.ts:317-353`), but `LIFECYCLE_CHAINS` contains only crop, dairy, apiary, and livestock chains (`:360-365`), so `allDuties()` (`:368-370`) omits the pond duties. The nightly system emits `POND_SEASON` notices (`src/farmbench/engine/animal-enterprises.ts:294-302`) but does not gate growth, and build/stock/harvest have no season check.

**Impact.** The advertised season window has no enforcement and no coverage check; an agent can ignore it with no consequence.

**Fix.** Add `AQUACULTURE_SEASON_CHAIN` to `LIFECYCLE_CHAINS` and enforce `POND_SEASON_START_DAY`/`END_DAY` in `buildFishPond`, `stockFishPond`, and `advanceAquacultureNight` (or rename the constants to notice days and remove gate language).

---

## N9 — Low: `aquaculture_year` driver polls a surface with no pond data (NEW)

**Evidence.** `src/farmbench/runner/lifecycle-drivers.ts:680-687` runs `runPhaseLoop` with `[{ name: 'get_enterprise_status', args: {} }]`, and `get_enterprise_status` has no aquaculture field (`src/farmbench/tools/registry/diversification.ts:213-236`, probe confirmed). The driver therefore cannot verify any pond state even though it is titled "Aquaculture year".

**Impact.** The published coverage probe gives false confidence: it exercises no pond mutation or status read.

**Fix.** Change the driver call to `get_fish_pond_status` (and optionally a short build/stock/care sequence) and assert pond fields in `tests/unit/agent-readiness-wave-h.test.ts:319-329`.

---

## Verification checklist for a fix

- `bun run check` (lint, types, architecture, catalog, tests) passes; `lat check` passes after any `lat.md/` updates.
- Fixed-seed (`seed: '1'`) dispatcher probe reports: `get_enterprise_status` includes aquaculture; observation `opportunities` includes the pond lever; `manage_fish_pond` input schema includes `pondId`; `advance_aquaculture_night` is either removed or callable; harvest posts labor and resolves its enabling tool; grade A settles above grade C; a full build -> stock -> care -> harvest -> sell cycle yields `scoreFarmRun(...).profitCents > 0` after repricing.
- Two same-year harvests still yield distinct lot ids and no harness errors; pond-free runs remain hash-identical.
