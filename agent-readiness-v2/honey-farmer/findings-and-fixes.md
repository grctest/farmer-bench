# Findings and fixes — honey farmer (v2, apiary only)

Severity reflects impact on an AI agent completing a profitable 365-day apiary-only season through the **public tool surface**. "Verified" means reproduced with `createRun({ seed:'1' })` → `createSession` → `invokeTool` (no live model provider), or confirmed directly in current source. Status is relative to the stale v1 review in `agent-readiness/honey-farner/`.

## Summary of status changes since v1

| v1 finding | v2 status |
|---|---|
| HF-1 schema gaps | **FIXED** |
| HF-2 stand-plan dead end | still-open |
| HF-3 duplicate notice crash | **FIXED** |
| HF-4 calibration dead code | still-open |
| HF-5 no apiary observations/alerts | still-open (+ NEW HF-14 lever truncation) |
| HF-6 pollination without delivery | still-open |
| HF-7 watering no-op / in-place mutation | in-place mutation **FIXED**; functional no-op still-open |
| HF-8 advisory harvest actions | still-open |
| HF-9 grade/oversupply never reach cash | grade **FIXED**; oversupply/carryover still-open |
| HF-10 self-reported standing | still-open |
| HF-11 misleading reads | colonyId filter on `get_apiary_quality` **FIXED**; remaining fields still-open |
| HF-12 `sell_product` omits channel | **FIXED** |
| HF-13 minor inconsistencies | still-open |
| Profit conclusion | still-open (NEW HF-15) |

## Critical

### HF-1 — The advertised `manage_bees` tool can express its actions — FIXED since v1
**Where:** `src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS:24-103`, `#fallbackArgKeysFor:140-151`; `src/farmbench/tools/registry.ts#fallbackInputSchema:224-237`.
**Evidence (verified):** v1 reported the exported `manage_bees` schema lacked `site`, `inventoryLotId`, `quantityKg`, `offerId`, `hiveCount`, `standPlanId`, `waterCheckPassed`, `distanceKm`, `nightMove`, `crewSize`. Current `COMMON_TOOL_ARG_KEYS` contains every one of these (and `channel`, `quantityL`, `colonyId`, `contractId`) and is merged into every generated fallback schema. A seed-1 probe of `exportToolSchemas()` showed `manage_bees` with all of them, and `sell_product` with `channel`. Dispatch still normalises aliases via `registry-types.ts#normalizeToolArgKeys`.
**Residual risk:** the schema is a broad union of all tool keys rather than a per-action `allOf`; it is permissive but no longer blocking.
**Fix:** none required. Optionally add a registry test asserting every `stringArg`/`numberArg` key used by `manageBees*` appears in the exported schema.

### HF-2 — `requireStandPlan` is a dead end on a fresh farm — still-open
**Where:** `src/farmbench/tools/livestock/registry-apiary-upkeep.ts#requireStandPlan:118-141`, `#planHiveMove:148-229`, `#manageApiaryUpkeep:295-414`; `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:83-91,124-148`.
**Evidence (verified):** seed-1 probe — establish 3, `accept_contract` (reserves `B-001`), then `place B-001` → `STAND_PLAN_REQUIRED` with reason "paid pollination needs a briefed move…" and **no `enablingTool`**. `plan_move(colonyId:'B-001', contractId:offerId, forageTarget:'F-001')` → OK (writes `hiveMovePlans`), retry `place` → still `STAND_PLAN_REQUIRED`. `stand_upkeep B-001` → OK (writes `standId`, `waterCheckPassed`, capacities — `apiarySeams` entry has **no `standPlanId`**), retry → still `STAND_PLAN_REQUIRED`. Only `place(..., standPlanId:'PLAN-1')` succeeds (`requireStandPlan:129-131` checks `seamPatch?.standPlanId ?? existing?.standPlanId`). The argument is now in the provider schema (HF-1 FIXED), but neither advertised action leads to it.
**Fix:** treat a `hiveMovePlans` entry whose `contractId` matches an accepted contract and names the colony as satisfying the plan, or have `planHiveMove` upsert `standPlanId` into the colony seam via `upsertApiarySeam` (`registry-apiary-upkeep.ts:95-112`). Add `data.enablingTool: 'manage_bees'` and the exact `standPlanId` argument to the rejection at `:132-140`. Advertise `plan_move`/`stand_upkeep` in the description (`apiary.ts:38-39`). Add a regression test across accept→plan_move→place.

### HF-3 — Two rationed input orders on one day crashed the run — FIXED since v1
**Where:** `src/farmbench/tools/registry/inputs.ts:268-271`; `src/farmbench/core/ids.ts#uniqueNoticeId:116-125`.
**Evidence (verified):** v1 produced two `NOTICE-INPUT-ETA-0-1` notices and a duplicate-id invariant crash. Current `order_input` wraps the id in `uniqueNoticeId(base, result.state.notices)`. Seed-1 probe with two rationed orders on day 1 produced `NOTICE-INPUT-ETA-0-1` and `NOTICE-INPUT-ETA-0-1-2`; `end_day` advanced to day 2 with no crash.
**Fix:** none required.

## High

### HF-4 — Published apiary calibration is still dead code — still-open
**Where:** `src/farmbench/engine/calibrated-livestock.ts#APIARY_BLOOM_CALENDAR:240`, `#CALIBRATED_APIARY:271-282` (`surplusHoneyLbPerHivePerYear:273`, `winterLossPct:280`, `pollinationContractCentsPerHive:282`), `#surplusHoneyRevenueCentsPerHive:286`, `#apiaryWinterSurvivors:302`; `src/farmbench/engine/bees.ts:3-8`.
**Evidence:** `bees.ts:3-8` is a pure `export { … } from './calibrated-livestock.ts'` block — there is no import/use of these symbols in the module. Live values come from `src/farmbench/catalog/data/apiary/apiary.json` (`pollination_fee_cents_per_colony:5000`, `daily_nectar_flow_kg:0.08`, `mite_*_efficacy`, `annual_queen_failure_probability`). Winter deficit is applied at `day === nectar_season_start_day` night (`bees.ts:691-711`), not at the year transition; a 365-day run never realises the calibrated winter-loss curve. The seed-1 offer was 4,682¢/hive vs the calibrated 6,500–9,000¢ band.
**Fix:** wire the constants into `createApiarySystem` (`bees.ts:398+`) — bloom calendar gates `inNectarSeason`, `apiaryWinterSurvivors`/winter loss at the spring transition, surplus/reserve honey and pollination fee in reporting and settlement — or remove the "calibrated values are live" claim from `lat.md/livestock.md#Apiary`.

### HF-5 — No apiary data or alerts in observations — still-open
**Where:** `src/farmbench/engine/observe.ts#Observation:416-470`, `buildObservation` alert list `:634-708`, opportunities `:841-842`; no `apiaryAlerts` in `src/`.
**Evidence (verified):** seed-1 probe with one established, placed colony returned observation keys without any `apiary` field and `alerts=[]`. No bee/apiary/hive/mite/honey alert function is imported in `observe.ts:90-140`. Feed ETA is at least recomputed per tick (`bees.ts:713-721`), but only visible via explicit `inspect`/`get_apiary_quality`.
**Fix:** add `apiaryAlerts(state)` to `src/farmbench/engine/bees.ts`, spread it into `observe.ts:679-708`, and add an `apiary` slice to `Observation` with colony health/population/honey/mite/feed-ETA/withdrawal/standing/bloom.

### HF-6 — Pollination contracts pay without delivering pollination — still-open
**Where:** `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts:121-190`; `src/farmbench/engine/bees.ts#createApiarySystem:767-820` (settlement), `:424-428` (rented colonies excluded from nectar).
**Evidence (verified):** seed-1 contract `POLL-0-60-240` on `B-001` settled 4,682¢ at day 240 night with no field, crop stand or `fieldId` seam; `pollinationFactor` affects only flowering crop stands, so no crop benefit was produced. Rented colonies also stop making honey for the whole window.
**Fix:** require an accepted contract to name a `fieldId` apiary seam with a pollination-sensitive crop stand in bloom during the window; otherwise settle a reduced booking fee or reject with an explicit code. Surface the honey-vs-pollination trade-off in `apiary.ts:38-39` and `foundation.ts:214-248`.

### HF-7 — Bee watering — in-place mutation FIXED, functional no-op still-open
**Where:** `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesWater:348-380` (copy at `:369-376`); `src/farmbench/engine/bees.ts:29` (`waterL?: number`).
**Evidence (verified):** v1 mutated `state.apiary` in place; current handler builds a copied array/entry and returns `{...state, apiary}`. Seed-1 probe `water B-002, 20 L` → `OK, newWaterL:20`; subsequent `end_day` succeeded. However, a repository-wide search shows `waterL` is written only here and never read by any engine system, so it still has no effect on health, honey or survival.
**Fix:** consume `waterL` in `createApiarySystem` (water-shortfall health/nectar factor) or remove `water` from the advertised `manage_bees` description and mark it read-only.

### HF-8 — Harvest-adjacent actions are advisories, not operations — still-open
**Where:** `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesGrade:1122-1148`, `#manageBeesExtraction:1150-1169`, `#manageBeesStorage:1171-1190`, `#manageBeesForage:1192-1239`; only `#manageBeesStanding:1241-1303` mutates.
**Evidence (verified):** each handler returns the original `state`. Seed-1 post-harvest probe: calling all four left inventory and ledger postings unchanged. `lat.md/tool-domains.md#Bee and apiary actions` presents them as distinct capabilities.
**Fix:** book extraction labour and reserve storage capacity in `extraction`/`storage`, or convert them to `get_*` reads with `readOnly: true` and correct the docs.

### HF-14 — The bees profit lever is truncated out of `get_observation` — NEW
**Where:** `src/farmbench/engine/observe.ts:22,28-29,841-842`; `src/farmbench/engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES:15-99` (`bees` at `:95-99`), `#visibleProfitOpportunities:188-194`.
**Evidence (verified):** `buildObservation` projects `visibleProfitOpportunities(state).slice(0, MAX_OBSERVED_OPPORTUNITIES)` where `MAX_OBSERVED_OPPORTUNITIES = 4`. Seed-1 probe with an apiary present: `get_observation.opportunities` = `crop`, `value_added_line`, `direct_sale`, `perennial`; `get_profit_levers` did list `bees`. Because `PROFIT_OPPORTUNITIES` is in stable catalog order and `bees` is 14th, a honey-only agent never receives the apiary lever through observation. This is a regression relative to v1, which saw `manage_bees` in opportunities.
**Fix:** make the slice apiary-aware — prioritise `bees` when `state.apiary.length > 0`, or raise `MAX_OBSERVED_OPPORTUNITIES` (`observe.ts:29`). Add a test asserting the apiary lever appears for a honey-only farm.

### HF-15 — No profitability floor / fixed-cost calibration — still-open (carried from v1 profit conclusion)
**Where:** `agent-readiness/implementation-status.md:180-183`; `README.md:3-7`; `src/farmbench/catalog/data/apiary/apiary.json` (`daily_nectar_flow_kg:0.08`).
**Evidence (verified):** two full 365-day seed-1 apiary runs closed at NAV 22,082,809¢ (grade A) and 22,052,884¢ (processing) from 27,486,000¢, i.e. −5,403,191¢ and −5,433,116¢. Grade now moves cash correctly (50,000¢ vs 20,000¢ for the same 100 lb lot), but overhead dominates. The reference driver loses ~$50k/yr on all seeds and no profitability floor exists.
**Fix:** needs external agronomic/economic data to set defensible replacement costs/yields; document the apiary-only strategy as non-profitable until then. Do not add an arbitrary local constant.

## Medium

### HF-9 — Grade reaches cash (FIXED); oversupply/carryover still advisory (PARTLY FIXED)
**Where (fixed):** `src/farmbench/tools/livestock/registry-livestock-sales.ts#honeyQualityMultiplier:87-100`, `:182-202,464-471`; `src/farmbench/engine/market-sale-paths.ts#GRADE_MULTIPLIERS:179-201`.
**Evidence (verified):** sale `revenueCents` multiplies by `honeyGradeMultiplier`; seed-1 grade A → 50,000¢ (×1), processing → 20,000¢ (×0.4), with `honeyGradeMultiplier` reported in `data` (`:564-566`). Caller price args are rejected (`:75-123`).
**Where (open):** `src/farmbench/engine/bees.ts#resolveHoneyOversupply`; `src/farmbench/tools/livestock/registry-apiary-upkeep.ts#honeyStorageEconomics:261-292`.
**Evidence (open):** oversupply discount and `HONEY_CARRYOVER_STORAGE_CENTS_PER_LB_WEEK` only feed the advisory `manageBeesStorage`; no ledger posting occurs at sale (`registry-livestock-sales.ts:511-539`).
**Fix:** persist grade on the honey lot (`registry-apiary-harvest.ts:234-243`) and post `resolveHoneyOversupply().storageCostCents`/`discountCents` when carryover actually occurs.

### HF-10 — Buyer standing is self-reported and disconnected from contracts — still-open
**Where:** `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesStanding:1241-1303`; `src/farmbench/engine/apiary-quality.ts#buyerStanding:226-285`; `src/farmbench/tools/livestock/registry-livestock-sales.ts:379-399`.
**Evidence:** `manageBeesStanding` writes caller-supplied counters onto every colony; `buyerStanding` maps 0/0/0/1 → score 54 → `watch` (100 lb cap), while large `deliveredContracts` reaches `preferred` (2,000 lb, +6%). Settlement (`bees.ts:792-797`) never increments standing counters.
**Fix:** derive standing from settled `apiaryContracts` and residue history in `createApiarySystem`; make the standing tool read-only.

### HF-11 — Misleading reads — partly fixed, rest still-open
**Where:** `src/farmbench/tools/livestock/registry-livestock-bees.ts:35-37`; `src/farmbench/tools/registry/foundation.ts#apiaryQuality:214-248`.
**Evidence:** `apiaryQuality` now filters by `colonyId` (`foundation.ts:215-217`) — v1 sub-issue FIXED — but its row still lacks health/population/honeyKg/mite/feed ETA (`:238-246`). `manage_bees inspect` still returns the full array regardless of `colonyId` (verified in seed-1 probe).
**Fix:** add colony condition fields to `apiaryQuality()` and filter `inspect` by `colonyId`.

### HF-13 — Minor inconsistencies / doc drift — still-open
**Evidence:** `manageBeesPlace` errors without `near_bloom_placement_factor` (`registry-livestock-bees-actions.ts:70-80`) while `manageBeesReposition` defaults to `1.15` (`:1020`). `products/livestock.json` claims no honey grade degradation while `dryStorageSuitability` (`apiary-quality.ts:120-175`) models it.
**Fix:** centralise the placement-factor lookup; reconcile the product note; update `lat.md/` after the tool/docs fixes.

## Low

### HF-12 — `sell_product` schema omits `channel` — FIXED since v1
**Evidence:** the exported `sell_product` schema now includes `channel` (verified seed-1 probe); the `auction` branch (`registry-livestock-sales.ts:139-165`) is reachable, gated to the nectar season.
**Fix:** none required.

## Cross-cutting state that is NOT a factor for this scenario

- The still-open shared `productUnits` pool in `collect` (chicken CF-5 / sheep F5) does not apply: honey lots are minted directly with `productId:'honey_extracted'` by `registry-apiary-harvest.ts:234-243`, never through `collect`.
- `hoof_trim` dead-end sessions, co-op failure capital calls, `water-rights.ts` irrigation ordering, `record_farm_plan` re-filing, `autoResumeDecision`, automation/sensor NAV buckets, and unwired `get_advice`/`executeCommand` are outside the apiary-only loop.
- Lint/typecheck/full-suite state: `implementation-status.md:172-193` reports the full suite green (2,791 pass) with only the pre-existing file-size gate outstanding; no code was changed by this audit.

## Validation notes

- `lat search` returned no results in this environment (no `LAT_LLM_KEY`), so grounding used direct reads of all non-test `lat.md/*.md` docs plus `README.md` and `implementation-status.md`/`CHANGELOG.md`, as the shared brief permits.
- All source line numbers above were checked against the current files in `/workspace/farmer-bench/src`.
- No files outside `agent-readiness-v2/honey-farmer/` were modified; `lat.md/` was left untouched.
