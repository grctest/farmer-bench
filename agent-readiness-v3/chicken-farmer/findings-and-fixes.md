# Findings and fixes — chicken farmer (v3)

Severity-ranked, with exact file/symbol-level fixes. Every finding was re-derived from current source and, where relevant, reproduced with fixed seed `1` through `createRun({seed:'1'})` + `createSession` + `invokeTool`. v1/v2 findings retain their CF numbers; NEW items are CF-18 onward.

Severity: **Critical** = core action unusable, crash, or money mis-settlement; **High** = blocks a correct/profitable poultry year or corrupts a core production mechanic; **Medium** = survivable drift/calibration gap; **Low** = minor contract/documentation drift.

Status legend: **FIXED** = verified closed in current source (probe evidence cited where relevant); **still-open** = reproduced or confirmed present now; **NEW** = first raised in this re-analysis.

---

## CF-18 — High — NEW — Registering a mature layer flock zeroes egg output for 147 days (STILL OPEN)

**Diagnosis.** `registerPoultryCycle` (`src/farmbench/engine/poultry.ts:98-119`) opts a herd in with `batches: []`. `layerProductionFactor` (`:375-386`) returns `{ layingHead: 0, multiplier: 0 }` when no batch is in `laying` phase, and the live tick applies that factor to every layer herd that has a `poultryCycle` (`src/farmbench/engine/livestock-tick.ts:722-725`, `:824-833`). The only assignment of `phase: 'laying'` anywhere in the tree is `poultry.ts:413`, which requires a placed `rearing` batch that is 126 days old, itself preceded by 21 days of incubation.

**Evidence.** Two seed-1 runs, each fed/watered for 6 days from a delivered `layer-ration` lot: unregistered opening flock → `productUnits: 234.6`; registered on day 1 → `productUnits: 0`. A full cycle probe (eggs set day 2, hatch day 23, placed day 25) stayed at 0 eggs through day 150, transitioned to `laying` on day 152, then 98 eggs (day 153) and 1,273 (day 165). A 365-day registered year lost 443,500¢ more cash than the unregistered year.

**Exact fix.** In `registerPoultryCycle` (`poultry.ts:98-119`), when the herd has live mature layer head and no batches, seed a `laying` batch from that head with `birdCount: herd.head`, `photoperiodHours: 14`, `shellQualityPct: 96`, `placementDay` set to the current day. Alternatively, in `layerProductionFactor` (`:375-386`), fall back to full output when a registered layer herd has no batches, applying the zero case only once a batch exists and is not yet laying. Add a regression that a registered opening flock keeps laying at approximately the unregistered rate.

## CF-15 — Medium — No profitable poultry-only year; fixed-cost calibration (STILL OPEN)

**Symptom.** Even with every wiring path correct, a legitimate layer-only year on seed 1 ends NAV-negative.

**Evidence.** Correct 365-day drivers (createRun/createSession/invokeTool; daily feed, water, collect, sell eggs; no exploits): unregistered flock → final cash 4,018,077¢ from 10,000,000¢ (Δ −5,981,923¢), terminal NAV 21,535,968¢ vs opening 26,586,000¢ (Δ ≈ −5,050,032¢); registered flock → cash 3,574,545¢, NAV 21,092,249¢. Household draw, rent and upkeep dominate; head attrition 60 → ~52. The reference driver loses ~50k¢/yr on all seeds and no profitability floor exists (`lat.md/agent-readiness#Post-v2 remediation pass`, `lat.md/validity-evidence#Baselines`).

**Exact fix.** Publish a calibrated poultry-only baseline (egg price, feed cost, replacement, household/rent allocation), then add a defensible profitability floor or explicitly document that a poultry-only year cannot clear current fixed costs. Do not patch arbitrary local constants. CF-18 must be fixed before re-measuring, because the registered path is the one the docs recommend.

## CF-9 — High — Lay multiplier decayed the stored egg pool (FIXED)

**v1/v2 symptom.** `advanceLayerProgramNight` multiplied `productUnits` nightly, so a 14 h / 96 % shell flock lost ~4 % of accumulated eggs per night.

**Current status: FIXED.** `advanceLayerProgramNight` (`src/farmbench/engine/poultry.ts:389-442`) now only performs the rearing→laying transition (`:403-417`) and molt recovery (`:420-435`); it no longer reads or writes `productUnits`. The multiplier is applied to daily accrual by `layerProductionFactor` (`:375-386`) through the live tick (`src/farmbench/engine/livestock-tick.ts:824-833`).

**Evidence.** Seed-1 full-cycle probe: `productUnits` 0 during rearing, 98 after one day of lay, monotonically increasing to 1,273 by day 165; no nightly decay.

**Fix.** None required. Keep a regression asserting a positive, stable daily increment at 14 h light with no reset on `collect`.

## CF-10 — High — Pullets laid during `rearing` (FIXED)

**Current status: FIXED.** `layerProductionFactor` (`poultry.ts:375-386`) returns `layingHead: 0` for a flock with no `laying` batch; `advanceHerdForTick` multiplies per-head output by `Math.min(1, layingHead / head)` (`livestock-tick.ts:824-833`).

**Evidence.** Seed-1 probe: hatched day 23, placed day 25, `productUnits` stayed 0 through day 150; eggs first accrued when the batch reached `laying` on day 152.

**Fix.** None required. Keep a 126-day regression that a placed chick batch yields zero eggs before lay.

## CF-1 — Critical — Provider schemas omitted handler arguments (FIXED)

**Current status: FIXED.** `COMMON_TOOL_ARG_KEYS` plus `fallbackArgKeysFor` (`src/farmbench/tools/input-schema-fallbacks.ts`) merge real handler keys into every generated schema; `exportToolSchemas()` probe confirmed `manage_poultry` exposes `eggs`/`hours`/`batchId`, and `buy_livestock`/`manage_livestock`/`sell_product`/`process_livestock` expose `speciesId`/`head`/`inventoryLotId`/`quantityKg`/`product`/`headCount`.

**Fix.** None required for native tool callers; see CF-20 for the residual text cheat-sheet.

## CF-2 — Critical — Owner-only Night passes skipped (FIXED)

**Current status: FIXED.** `runNightDomainPasses` (`src/farmbench/engine/labor-system.ts:535-556`) bundles `advanceHatcheryNight` (`:547`) and `advanceLayerProgramNight` (`:548`) and is called in the owner-only branch (`:585-595`).

**Evidence.** Seed-1 workerless run: 200 eggs set day 1, batch `incubating` → `rearing` on day 22 with `hatched: 191`, notice `NOTICE-HATCH-H-001-0-22` emitted, no hired worker.

## CF-3 — Critical — Processor prices / cull-cow exploit (FIXED)

**Current status: FIXED.** `send_to_processing` computes `payoutPerHead` per species and multiplies by `headCount` once (`src/farmbench/tools/registry/markets.ts:1470-1507`): layers at the `spent-hens` rate, broilers weight-graded at `meat-chicken`.

**Evidence.** Seed-1: 10 layers → `basePayoutCents: 1500`, welfare-adjusted `payoutCents: 1551`, receivable due day 15.

## CF-4 — Critical — `send_to_processing` ignored withdrawal (FIXED)

**Current status: FIXED.** `checkLivestockSaleAllowed` and `saleGateForHerd` gates at `markets.ts:1426-1437`; `process_livestock` applies the same at `src/farmbench/tools/registry/animal-care.ts:826-850`.

**Evidence.** Seed-1: treat → `withdrawalTicks: 48`; `send_to_processing` → `WITHDRAWAL_BLOCKED`, 48 remaining; `process_livestock` → `WITHDRAWAL_BLOCKED`, 47 remaining.

## CF-5 — High — `collect` shared product units (FIXED)

**Current status: FIXED.** `DAILY_COLLECT_PRODUCTS` restricts layer collect to `eggs` (`src/farmbench/tools/livestock/registry-livestock.ts:183-202`); other products are rejected with `VALIDATION_ERROR` + `enablingTool: 'process_livestock'`. Residual: `productUnitsByProductId` is only partially accrued for species with multiple daily outputs; harmless for poultry.

## CF-6 — High — `sell_product` spent-hen/meat-chicken dead ends (FIXED)

**Current status: FIXED.** `process_livestock` (`src/farmbench/tools/registry/animal-care.ts:740-906`) mints catalog-priced lots that `sell_product` settles.

**Evidence.** Seed-1: 5 head → lot `PROC-H-001-0-1-2`, value 750¢, grade A; `sell_product` → 776¢ revenue, cash +774¢.

## CF-7 — High — Genetics ledger cap crash (FIXED)

**Current status: FIXED.** `GENETICS_LEDGER_CAP = 400` (`src/farmbench/engine/livestock-cohorts.ts:75`) matches `MAX_ADVANCED_SYSTEM_ENTRIES = 400` (`src/farmbench/engine/state/invariants-advanced-systems.ts:33`). Seed-1: 1,000-head buy → OK, head 1,060, no crash.

## CF-8 — High — Duplicate notice IDs (FIXED)

**Current status: FIXED.** `uniqueNoticeId` at `src/farmbench/tools/registry/inputs.ts:269`. Seed-1: two same-day `order_input` calls both OK; 22-day advance clean.

## CF-11 — Medium — Poultry capacity ignored housing structures (FIXED)

**Current status: FIXED.** `placeChicks` resolves `herd.housingId`, computes `housingOccupancy` and calls `checkHousingCapacity` (`src/farmbench/engine/poultry.ts:258-270`); `buyLivestock` does the same (`src/farmbench/tools/livestock/registry-livestock-sales.ts:838-862`). The species caps remain only as no-structure fallbacks; opening seed-1 state has no structures, so the branch is dormant in a default run.

**Exact fix (residual).** Seed a default coop in the opening scenario or emit an `enablingTool: 'create_housing'` hint when no structure is found.

## CF-12 — Medium — Poultry seam not surfaced in observation/levers (FIXED, minor residual)

**Current status: FIXED for the operational need.** `PROFIT_OPPORTUNITIES` has a `poultry` lever (`src/farmbench/engine/profit-opportunities.ts:138-141`); `HerdObservation` includes `productUnits` and `avgWeightKg` (`src/farmbench/engine/observe.ts:189-200`); `poultryAlerts` now emits hatch/molt/shell/light in addition to place (`poultry.ts:472-506`) and is folded into observation (`observe.ts:930`). Residual: no `poultryCycle` summary in `HerdObservation`.

## CF-13 — Medium — Calibrated baselines not wired into the live path (FIXED)

**Current status: FIXED.** `CALIBRATED_SPECIES_BY_ID` and `SPECIES_LIFECYCLE_BASELINES[...].feedConversionRatio` are used by the live tick (`src/farmbench/engine/livestock-tick.ts:84,726-731`), replacing local growth constants for layer/broiler FCR.

## CF-14 — Medium — Reflection/round budget absent from prompt (FIXED)

**Current status: FIXED.** `PROMPT_TEMPLATE_LINES` at `src/farmbench/providers/prompt.ts:86-96` states reflection → `end_day` and per-phase round budgets. Probes confirmed the three-`end_phase` → reflection → `end_day` sequence. Text cheat-sheet residual tracked as CF-20.

## CF-16 — Low — Processor delivery slots not enforced (FIXED)

**Current status: FIXED.** `send_to_processing` calls `processorDeliverySlots` with `DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD` and per-day usage, returning `NO_DELIVERY_SLOT` when exhausted (`markets.ts:1438-1469`; engine `src/farmbench/engine/livestock-processing.ts:24,213`).

## CF-17 — Low — Egg shell quality cosmetic at settlement (FIXED)

**Current status: FIXED.** `eggShellQualityMultiplier` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:124-142`) feeds `productQualityMultiplier` into cash settlement (`:226-251`, reported `:696-697`), while `layerProductionFactor` also applies shell quality to lay rate. Lighting/molt now have a sale-side payoff.

## CF-19 — Low — NEW — Reserves mortality helpers are superseded stubs (STILL OPEN)

**Symptom.** `lat.md/nutrient-herd-detail#Reserves and mortality` documents `dailyMortality` (`src/farmbench/engine/livestock-reserves.ts:176`) and `reserveCoverageDays` (`:240`) as the live mortality/coverage path, but the only caller of `dailyMortality` is `mortalityCheck` (`src/farmbench/engine/livestock.ts:141-150`), which `src/farmbench/engine/livestock-tick.ts:2-5` explicitly flags as a superseded stub. The live tick uses `discipline.mortalityRate/4`, cohort mortality, disease, thermal and condition terms (`:770-783`).

**Exact fix.** Either import and use `dailyMortality` in `advanceHerdForTick`, or remove the stale `mortalityCheck` re-export and update `lat.md/nutrient-herd-detail#Reserves and mortality` to cite the live expression. Low impact on a poultry season.

## CF-20 — Low — NEW — Text argument cheat-sheet omits poultry/sale keys (STILL OPEN)

**Symptom.** `CORE_TOOL_ARGUMENTS` (`src/farmbench/providers/prompt.ts:102-134`) lists `manage_livestock: ['action','herd_id']` and `order_input: ['product','qty']`, but no `manage_poultry`, `buy_livestock`, `sell_product`, `process_livestock` or `send_to_processing`. Native fallback schemas cover these, so tool-native callers are unaffected; text-only callers lose a convenience.

**Exact fix.** Add `manage_poultry: ['action','herdId','eggs','batchId','hours']`, `buy_livestock: ['speciesId','headCount']`, `sell_product: ['product','qty']`, `process_livestock: ['herdId','headCount','product']`, and `send_to_processing: ['species','headCount']` to `CORE_TOOL_ARGUMENTS` at `prompt.ts:102-134`.

## CF-21 — Low — NEW — Documentation drift (STILL OPEN; outside this folder's write scope)

**Symptom.** `lat.md/livestock#Poultry lifecycle and hatchery` still says `advanceLayerProgramNight` "applies photoperiod and molt multipliers to accrued egg units", which is no longer true after CF-9; `lat.md/tool-catalog.md#Field and animals` omits `poultryToolEntries` and `predationToolEntries`; the prompt names `manage_species_detail` where the shipped tool is `register_species_detail` (`src/farmbench/tools/registry/species-husbandry.ts`).

**Exact fix.** Parent-agent edit to `lat.md/livestock.md`, `lat.md/tool-catalog.md` and the prompt file. Not applied here: this audit writes only inside `agent-readiness-v3/chicken-farmer/`.

---

## Recommended fix order

1. **CF-18** — remove the registration production blackout; every downstream measurement depends on it.
2. **CF-15** — with production corrected, re-measure the seed-1 poultry-only baseline and publish a defensible calibration/profitability decision.
3. **CF-19 / CF-20 / CF-21** — close the advisory drift between docs, prompt cheat-sheet and live code.
4. Preserve all FIXED paths (CF-1..CF-8, CF-9..CF-14, CF-16, CF-17) with their existing regression tests; do not reintroduce the cull-cow, withdrawal, collect-relabel or stored-pool-decay exploits.
