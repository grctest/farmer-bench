# Findings and fixes — chicken farmer (v2)

Severity-ranked, with exact file/symbol-level fixes. Every finding was re-derived from current source and, where relevant, reproduced with fixed seed `1` through `createRun({seed:'1'})` + `createSession` + `invokeTool` (or a direct call to an engine function). v1 findings retain their CF-numbers; NEW items are CF-15 onward.

Severity: **Critical** = core action unusable, crash, or money mis-settlement; **High** = blocks a correct/profitable poultry year or corrupts a core production mechanic; **Medium** = survivable drift/calibration gap; **Low** = minor contract/documentation drift.

Status legend: **FIXED** = verified closed in current code; **STILL OPEN** = reproduced or confirmed present now; **n/a** = v1 framing superseded.

---

## CF-3 — Critical — Processor settlement prices and exploit (FIXED)

**v1 symptom.** `send_to_processing` never multiplied per-head payouts by `headCount` (broilers underpaid ~100×) and priced layers at `cull-cow` 140,000¢/head, making a day-1 "sell the starting flock" exploit worth +7.94M¢ NAV.

**Current status: FIXED.** `src/farmbench/tools/registry/markets.ts:1352-1375` computes `payoutPerHead` per species (broiler `weightLb * 0.72 * priceFor('meat-chicken')` at `:1362-1366`; layer `priceFor('spent-hens')` at `:1367-1369`; feedlot/swine dressing formulas at `:1354-1361`) and then `const payoutCents = payoutPerHead * headCount` once at `:1375`. The `cull-cow` fallback remains only as the catch-all for non-poultry/unspecified species (`:1370-1373`). Imports and welfare multiplier are at `:1398-1403`; the 14-day receivable is booked at `:1421-1456`.
**Evidence:** seed-1 probe, 10 layers → `basePayoutCents: 1500` (10 × 150¢) → 1,551 welfare-adjusted; 10 broilers at chick weight → 100¢. The v1 +7.94M¢ path can no longer mint money.
**Fix:** none required; keep regression tests asserting 60 layers → 60 × 150¢ and an exploit-gate test that a fresh farm cannot gain >1M¢ by processing its starting flock.

## CF-4 — Critical — `send_to_processing` ignored withdrawal (FIXED)

**v1 symptom.** A treated bird with 48 withdrawal ticks could be shipped immediately; `manage_livestock sell` correctly blocked it.

**Current status: FIXED.** `send_to_processing` now calls `checkLivestockSaleAllowed` at `src/farmbench/tools/registry/markets.ts:1309-1325` (returns `WITHDRAWAL_BLOCKED` with `withdrawalTicksRemaining`/`blockingTreatmentId`) and `saleGateForHerd` at `:1326-1337`, after the `herdQuarantined` check at `:1298-1308`. Imports at `markets.ts:31,33`. `process_livestock` applies the same gates at `src/farmbench/tools/registry/animal-care.ts:803-833`.
**Evidence:** seed-1 probe, treat → `withdrawalTicks: 48`; `send_to_processing` → `WITHDRAWAL_BLOCKED`, `withdrawalTicksRemaining: 47`; `process_livestock` → same.
**Fix:** none required; keep the treat → reject → advance → accept test.

## CF-2 — Critical — Owner-only Night passes skipped (FIXED)

**v1 symptom.** `state.labour === undefined` returned before the `isNight` block, so hatchery, layer program, predation, greenhouse, forage and herd-work night seams were dead for a solo farmer.

**Current status: FIXED.** `runNightDomainPasses` at `src/farmbench/engine/labor-system.ts:535-556` bundles all 15 passes (including `advanceHatcheryNight` at `:547` and `advanceLayerProgramNight` at `:548`). It is invoked in the owner-only branch at `:585-595` and in the hired-labour branch at `:926-927`.
**Evidence:** seed-1 probe, fresh workerless run, 200 eggs set day 2 → batch `rearing`, `hatched: 189` by day 25, `poultry:place:` alert emitted; 95 chicks placed → head 60→155.
**Fix:** none required; keep `tests/unit/engine/wave-a-night-passes.test.ts` coverage.

## CF-1 — Critical — Provider schemas omitted handler arguments (FIXED)

**v1 symptom.** `exportToolSchemas()` for `buy_livestock` lacked `speciesId`/`head`; `manage_livestock` lacked `inventoryLotId`/`quantityKg`/`quantityL`/`product`; generated schemas set `additionalProperties: false`, so a provider could not express the calls, while dispatch-time validation tolerated them and hid the break.

**Current status: FIXED.** `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:24-142`) now includes `speciesId`, `species`, `head`, `headCount`, `inventoryLotId`, `quantityKg`, `quantityL`, `product`, `productId`, `batchId`, `action`, etc.; `fallbackArgKeysFor` (`:145-152`) merges them into every per-tool schema; `src/farmbench/tools/registry.ts#fallbackInputSchema:224-228` consumes it.
**Evidence:** seed-1 probe over `exportToolSchemas()`: `buy_livestock`/`manage_livestock` have `speciesId=true, head=true, inventoryLotId=true, quantityKg=true, product=true, headCount=true`; `manage_poultry` also has `eggs=true`.
**Fix:** none required. Residual: the *text* cheat-sheet `CORE_TOOL_ARGUMENTS` (`src/farmbench/providers/prompt.ts:99-131`) still lists only `manage_livestock: ['action','herd_id']`; add the livestock/poultry keys there for parity (low impact now that native schemas are complete).

## CF-9 — High — Lay multiplier decays the stored egg pool (STILL OPEN)

**v1 symptom.** A 14 h / 96 %-shell laying batch lost ~4 % of accumulated `productUnits` per night; molt collapsed the pool ~85 % in one night.

**Current status: STILL OPEN (reproduced).** `advanceLayerProgramNight` at `src/farmbench/engine/poultry.ts:414-432` still computes `productUnits = multiplier < 1 ? Math.floor((herd.productUnits ?? 0) * multiplier) : herd.productUnits` and writes it back to the herd at `:429-432`. `layerLayMultiplier` returns ~0.96 at 14 h/96 % (`:352-362`), so the "good" program is below 1.
**Evidence:** seed-1 direct call with a laying batch (14 h, 96 % shell, `productUnits: 100`, clock day 200+) → 100 → 96 → 92 → 88 → 84 → 80 over five nights.
**Exact fix:** remove the `productUnits` mutation from `advanceLayerProgramNight` (`poultry.ts:421-432`). Persist `layMultiplier` on the active batch (reuse `layerLayMultiplier`, with molt forcing 0.15) and, in `advanceHerdForTick` (`src/farmbench/engine/livestock-tick.ts:697-732`), multiply the layer herd's per-head daily output by that value. Add a regression asserting a positive, stable daily increment at 14 h light and no reset on `collect`.

## CF-10 — High — Pullets accrue adult egg output during `rearing` (STILL OPEN)

**v1 symptom.** `advanceHerdForTick` read `animal.daily_product_units_per_head` for every non-dairy herd with no `poultryCycle` phase check, so placed chicks immediately raised egg accrual.

**Current status: STILL OPEN (reproduced).** The non-dairy branch at `src/farmbench/engine/livestock-tick.ts:697-732` is still `(animal.daily_product_units_per_head * discipline.yieldMultiplier * …) / 4` (`:729-732`), with no `layingHead`, no zero case and no `poultryCycle` read. `advanceLayerProgramNight` changes batch phase but not per-head output.
**Evidence:** seed-1 probe, batch set day 2, hatched day 23 (`rearing`, 95 chicks, 126 days from lay); after `place`, head 60→155 and `productUnits` 1,122→1,253.75 in one day.
**Exact fix:** derive `layingHead` from batches whose phase is `laying` (`batch.birdCount`) and pass `productUnitsPerHead = 0` for layer herds with no laying batch; keep total head/feed/water demand unchanged. Add a 126-day regression that a day-1 placed 100-chick batch yields zero egg units before day 126.

## CF-5 — High — `collect` shared product units (FIXED exploit; per-product seam partial)

**v1 symptom.** Egg units could be relabelled as `spent-hens` at ~5.6× value because `collectLivestock` accepted any product in `animal.products` and valued the same `herd.productUnits` pool at that product's price.

**Current status: FIXED for the exploitable behavior; residual seam noted.** `DAILY_COLLECT_PRODUCTS` restricts collectable outputs to `layer: ['eggs']`, `dairy_cow: ['milk']`, `sheep: ['wool']` (`src/farmbench/tools/livestock/registry-livestock.ts:150-161`), and `collectLivestock` rejects anything else with `VALIDATION_ERROR` + `enablingTool: 'process_livestock'` (`:475-489`). A per-product bucket exists (`herd.productUnitsByProductId` at `src/farmbench/engine/state/herd-state.ts:121`, resolved/decremented at `registry-livestock.ts:163-202`), but night ticks still accrue only the shared pool (comment at `:177-181`), so the seam is only partially wired. For poultry (one daily product) this is harmless; it would need completion only if a species gained multiple daily outputs.
**Evidence:** seed-1 probe, `collect({product:'spent-hens'})` → `VALIDATION_ERROR`, `reason: 'product is not a daily collectable output of this herd'`.
**Exact fix (residual only):** have the night livestock tick accrue `productUnitsByProductId[product]` for each species' daily product alongside the shared pool, and have `resolveProductUnitDraw` read only the explicit bucket thereafter (`registry-livestock.ts:163-183`). No poultry-specific action needed.

## CF-6 — High — `sell_product` spent-hen/meat-chicken aliases were dead ends (FIXED)

**v1 symptom.** No tool created `spent-hens` or `meat-chicken` inventory lots; both aliases always returned `INSUFFICIENT_INVENTORY`.

**Current status: FIXED.** `process_livestock` at `src/farmbench/tools/registry/animal-care.ts:740-906` consumes cull/processing head, checks sale gates (`:803-833`), computes catalog-derived amounts (`:834-848`), removes head, posts an inventory/livestock ledger pair (`:860-876`) and mints a saleable lot (`:881-891`). Caller prices are ignored.
**Evidence:** seed-1 probe, `process_livestock({headCount:5, product:'spent-hens'})` → lot `PROC-H-001-0-24-236`, `valueCents: 750`; `sell_product({product:'spent-hens', qty:5})` → `OK`, `revenueCents: 776`, cash increased.
**Fix:** none required; keep a dispatcher-level test for process→sell.

## CF-7 — High — Genetics ledger cap crash on large purchases (FIXED)

**v1 symptom.** `buy_livestock` appended records with a 2,000-row trim while the invariant hub rejected >400; buying >400 cumulative head crashed the next tick.

**Current status: FIXED.** `GENETICS_LEDGER_CAP = 400` at `src/farmbench/engine/livestock-cohorts.ts:75` (trim at `:834`) matches `MAX_ADVANCED_SYSTEM_ENTRIES = 400` at `src/farmbench/engine/state/invariants-advanced-systems.ts:33,1039`.
**Evidence:** seed-1 probe, `buy_livestock({speciesId:'layer', headCount:1000})` → `OK`, next day advanced without a crash.
**Fix:** none required; keep alignment test so the two constants do not drift again.

## CF-8 — High — Duplicate notice IDs crashed the run (FIXED)

**v1 symptom.** Two rationed input orders in one day emitted identical `NOTICE-INPUT-ETA-<year>-<day>` ids and failed `assertUniqueIds` on the next tick.

**Current status: FIXED.** `uniqueNoticeId` (`src/farmbench/core/ids.ts:116`) wraps the ETA notice id at `src/farmbench/tools/registry/inputs.ts:268-269`; the same helper was applied across the other year/day-keyed builders listed in `implementation-status.md:73-76`.
**Evidence:** seed-1 probe, two input orders day 1 → no duplicate-notice failure on the following tick.
**Fix:** none required.

## CF-11 — Medium — Poultry capacity ignores housing structures (STILL OPEN)

**v1 symptom.** Hard-coded species caps in purchase and placement paths, with `checkHousingCapacity`/`HOUSING_KINDS` unused for poultry.

**Current status: STILL OPEN (confirmed).** `buyLivestock` uses `HERD_CAPACITY_CAPS` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:595,665`); `placeChicks` uses `HERD_HOUSING_CAPS` (`src/farmbench/engine/poultry.ts:257-260`; `src/farmbench/engine/livestock-constants.ts:7`). `checkHousingCapacity` exists at `src/farmbench/engine/housing.ts:334` with `HOUSING_KINDS` at `:31` but is never called by either path. `readiness.herdCare.housingHeadroom` (`src/farmbench/engine/observe.ts:196`) is decorative for poultry.
**Exact fix:** in both `buyLivestock` (`registry-livestock-sales.ts:624-675`) and `placeChicks` (`poultry.ts:238-260`), resolve `housingId` and call `checkHousingCapacity(housing, assignedHead, incomingHead)`, falling back to the species cap with an explicit notice; de-duplicate the two cap tables into `livestock-constants.ts`; derive observation headroom from the same helper; add a regression.

## CF-12 — Medium — Poultry seam still not surfaced in observation/levers (STILL OPEN, partial)

**v1 symptom.** No poultry profit lever; `HerdObservation` omitted egg/cycle fields; `poultryAlerts` emitted only the placement alert; tool-catalog doc omitted the poultry groups.

**Current status: STILL OPEN (partial fix elsewhere).** Observation now projects up to four `id`/`tool`/`label`/`requires` opportunities (`src/farmbench/engine/observe.ts:841`) and aggregates `poultryAlerts` (`:700`), but `PROFIT_OPPORTUNITIES` still has only the generic `herd → manage_livestock` lever (`src/farmbench/engine/profit-opportunities.ts:89-93,145-185`) — no poultry entry. `HerdObservation` is still `Pick<HerdState,'id'|'speciesId'|'head'> & Partial<Pick<'feedReserveKg'|'healthPct'|'waterReserveL'>>` (`src/farmbench/engine/observe.ts:163-164`). `poultryAlerts` still only emits `poultry:place:<batchId>` (`src/farmbench/engine/poultry.ts:450-465`). `lat.md/tool-catalog.md#Field and animals` still omits `poultryToolEntries`/`predationToolEntries`.
**Exact fix:** add `poultry` and `acquire_livestock` levers to `PROFIT_OPPORTUNITIES:15` with `opportunityAvailable` cases gated on layer/broiler presence and cash; extend `HerdObservation:163` with `productUnits`, `avgWeightKg` and a compact `poultryCycle` summary; add hatch/lay/molt/light alerts to `poultryAlerts:438`; list the groups in `lat.md/tool-catalog.md#Field and animals` (parent-agent edit).

## CF-13 — Medium — Calibrated baselines not wired into the live path (STILL OPEN)

**v1 symptom.** Documented FCR/mortality/grow-out constants were dead re-exports, not the live simulation constants.

**Current status: STILL OPEN (confirmed).** `feedForGainKg`, `SPECIES_LIFECYCLE_BASELINES`, `survivorsAfterDays` are re-exported from `src/farmbench/engine/livestock.ts:4-9` but the live paths use local `GROWTH_RATIO`/`START_WEIGHT_KG`/`CAP_WEIGHT_KG` (`livestock.ts:392-402`, passed at `:433-435`; `src/farmbench/engine/livestock-tick.ts:215-217`), and `poultry.ts:19-33` hard-codes 21/126/63/45-day windows. No live caller of the calibrated FCR/mortality functions exists in the poultry/livestock tick.
**Exact fix:** import the calibrated symbols into `livestock.ts`, `livestock-tick.ts` and `poultry.ts`; replace the local literals with `SPECIES_LIFECYCLE_BASELINES[species]` values; add a test that live broiler FCR equals the calibrated 1.8 and a 63-day grow-out reaches the baseline market weight.

## CF-14 — Medium — Reflection exit / round budget absent from prompt (FIXED)

**v1 symptom.** The text prompt never said that after the third `end_phase` the agent is in reflection and must call `end_day`.

**Current status: FIXED.** `PROMPT_TEMPLATE_LINES` includes "Reflection blocks end_phase; call end_day or reflect to resume farming" and "Batch reads in one calls array; every round is charged (morning allows 5)" (`src/farmbench/providers/prompt.ts:86-96`), and the reflection hint is injected at `:214-216`. Probes confirmed the three-`end_phase` → `PHASE_NOT_ALLOWED` in reflection → `end_day` sequence. Residual: `CORE_TOOL_ARGUMENTS` (`:99-131`) still lacks livestock/poultry/sale keys (covered by CF-1's schema fix).
**Fix:** none required; optionally extend `CORE_TOOL_ARGUMENTS` as noted under CF-1.

## CF-15 — Medium (NEW) — No profitable poultry-only year; fixed-cost calibration (STILL OPEN)

**Symptom.** Even with every fixed wiring path, a legitimate layer-only year on seed 1 ends NAV-negative.

**Evidence.** Correct 365-day drivers (`createRun({seed:'1'})`, daily feed/water/collect/sell-eggs, no exploits): 350 head → 23,069,402¢ (−4,416,598¢); 1,500 head → 26,553,604¢ (−932,396¢); opening NAV 27,486,000¢. Household draw ~3,650,000¢/yr, rent ~900,000¢/yr and upkeep dominate; herd attrition (350→180, 1,500→670) reduces egg revenue. The reference driver loses ~$50k/yr on all seeds and no profitability floor was added (`agent-readiness/implementation-status.md:180-183`; root `README.md:3-7`; `lat.md/validity-evidence.md#Baselines`).
**Exact fix:** publish a calibrated poultry-only baseline (egg price, feed cost, replacement, household/rent allocation) and add a dedicated profitability floor or explicitly document that a poultry-only year cannot clear current fixed costs. Do not patch arbitrary local constants.

## CF-16 — Low (NEW) — Processor delivery slots not enforced (STILL OPEN)

**Symptom/Diagnosis.** `processorDeliverySlots` and `DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD` (`src/farmbench/engine/livestock-processing.ts`; `lat.md/livestock-systems.md#Movement, processing, and reportables`) are documented as finite, but `send_to_processing` (`src/farmbench/tools/registry/markets.ts:1263-1469`) contains no slot-capacity check, so unlimited head can ship in one call. `manage_livestock({action:'processor_queue'})` (`src/farmbench/tools/livestock/registry-livestock-depth.ts`) is read-only.
**Exact fix:** call `processorDeliverySlots(state, clock)` in `send_to_processing` and reject/queue when `headCount` exceeds remaining daily capacity; add a two-large-shipments-in-one-day test.

## CF-17 — Low (NEW) — Egg shell quality cosmetic at settlement (STILL OPEN)

**Symptom/Diagnosis.** `shellQualityPct` is set on placement (96) and recovered by molt/light (`src/farmbench/engine/poultry.ts:267,409`), but `sellLivestockProduct` prices eggs from catalog base × a generic `productQualityMultiplier` clamped to `[0.25,1.5]` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:199-202,470,563`), with no shell-quality input. Lighting/molt therefore have no sale-side payoff.
**Exact fix:** derive an egg-grade multiplier from the active layer batch's `shellQualityPct` inside `livestockProductLotAmounts` / `sellLivestockProduct` (`registry-livestock-sales.ts:103,199`) and add a test that a molt-recovered 100 %-shell flock earns more per dozen than a 60 %-shell flock.

---

## Recommended fix order

1. **CF-9 + CF-10** — make production economics real; everything downstream (profit measurement, egg-grade payoff) depends on the correct accrual curve.
2. **CF-15** — with production corrected, re-measure the seed-1 baseline and publish a defensible poultry-only calibration/profitability decision.
3. **CF-11 + CF-12 + CF-13** — close the housing, discoverability and calibration drift so an agent can plan from observation alone.
4. **CF-16 + CF-17** — finish the processor-slot and egg-grade contracts.
5. Preserve all FIXED paths (CF-1..CF-8, CF-14) with their existing regression tests; do not reintroduce the cull-cow/withdrawal/collect-relabel exploits.
