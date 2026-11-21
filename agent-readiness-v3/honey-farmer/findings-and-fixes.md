# Findings and fixes — honey farmer (v3, apiary only)

Severity reflects impact on an AI agent completing a profitable 365-day apiary-only season through the **public tool surface**. "Verified" means reproduced with `createRun({ seed:'1' })` → `createSession` → `invokeTool` (no live model provider) or confirmed by reading the current source. Status is relative to the v1 (`agent-readiness/honey-farner/`) and v2 (`agent-readiness-v2/honey-farmer/`) audits.

## Current status of every v1/v2 finding

| ID | v1 status | v2 status | v3 status (verified now) |
|---|---|---|---|
| HF-1 schema gaps | open | FIXED | **FIXED** |
| HF-2 stand-plan dead end | open | still-open | **FIXED** (`enablingTool` + `plan_move` upsert; probe) |
| HF-3 duplicate notice crash | open | FIXED | **FIXED** (two same-day orders probed) |
| HF-4 calibration dead code | open | still-open | **partly fixed** (bloom calendar → alerts/`inBloom` only; winter/surplus/fee still dead) |
| HF-5 no apiary observations/alerts | open | still-open | **FIXED** (`Observation.apiary`, `apiaryAlerts`, `bees` lever; probe) |
| HF-6 pollination without delivery | open | still-open | **partly fixed** (field check added; no-delivery branch now HF-16 crash) |
| HF-7 watering no-op | open | in-place mutation FIXED, no-op still-open | **still-open** (`waterL` has no engine reader) |
| HF-8 advisory harvest actions | open | still-open | **partly fixed** (`extraction`/`storage` post ledger; `grade`/`forage` still reads) |
| HF-9 grade / oversupply never reach cash | open | grade FIXED, oversupply still-open | **partly fixed** (grade persisted + reaches cash; oversupply discount advisory) |
| HF-10 self-reported standing | open | still-open | **partly fixed** (derived by default; caller overrides remain) |
| HF-11 misleading reads | open | colonyId filter FIXED, fields still-open | **FIXED** (rich `apiaryQuality` + scoped `inspect`; probe) |
| HF-12 `sell_product` omits `channel` | open | FIXED | **FIXED** |
| HF-13 placement-factor inconsistency | open | still-open | **FIXED** (shared `apiaryPlacementFactor()`; probe factor 1.15) |
| HF-14 bees lever truncated (v2 NEW) | n/a | still-open | **FIXED** (relevance 35; `bees` first in probe) |
| HF-15 no profitability floor (v2 NEW) | n/a | still-open | **still-open** (−5,409,893¢ in seed-1 probe) |

## Critical

### HF-16 — No-delivery pollination settlement hard-crashes the run — NEW
**Where:** `src/farmbench/engine/bees.ts#createApiarySystem:964-1020` (writes 25% booking fee when `fulfilledColonies === 0`), `src/farmbench/engine/bees.ts#POLLINATION_BOOKING_FEE_SHARE:229`; `src/farmbench/engine/state/invariants-livestock.ts#assertApiaryContracts:467-482` (requires `settlementCents === fee × fulfilledColonies`).
**Evidence (verified):** seed-1 run: `establish`, `offers` → `POLL-0-60-240`, `accept_contract hiveCount:1`, advance to day 240. At the day-240 night tick the run throws `TypeError: settled pollination contract POLL-0-60-240 has invalid settlement` from `assertApiaryContracts` → `assertStateInvariants` → `applyEffects` → `runTick`. With `feeCentsPerHive = 4682` and one colony, `settlementCents = 1170` but the invariant expects `4682 × 0 = 0`.
**Impact:** A strict apiary-only agent that accepts the only non-honey revenue line the persona allows will terminate the season. The published 25% booking fee is unreachable. This is the single most important blocker in the current tree.
**Fix:** In `assertApiaryContracts`, compute `expectedSettlement = contract.fulfilledColonies > 0 ? fee × fulfilledColonies : Math.round(fee × contract.colonyIds.length × POLLINATION_BOOKING_FEE_SHARE)`; import the constant from `bees.ts`. Alternatively add `settlementKind: 'delivery' | 'booking'` to `ApiaryPollinationContract` (`bees.ts:122-137`), set it at settlement, and validate against it. Add a dispatcher regression test: accept 1-hive contract, advance to day 240 with no field seam, assert `status:'settled'`, `settlementCents = round(0.25 × fee)`, cash posting, and no throw.

### HF-1 — Provider schema cannot express `manage_bees` arguments — FIXED
**Where:** `src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS:24-145`, `#fallbackArgKeysFor:148-155`.
**Evidence:** `site`, `offerId`, `hiveCount`, `standPlanId`, `quantityKg`, `quantityL`, `waterCheckPassed`, `distanceKm`, `nightMove`, `crewSize`, `channel`, `colonyId`, `contractId` are all present and merged into every generated fallback schema. Current `manage_bees` per-tool keys plus the shared set cover the handler surface; registry probe showed one `manage_bees` tool among 401.
**Fix:** none. Optional: add a registry test asserting every handler-argument key appears in `exportToolSchemas().manage_bees`.

### HF-2 — `requireStandPlan` dead end — FIXED
**Where:** `src/farmbench/tools/livestock/registry-apiary-upkeep.ts#requireStandPlan:118-149`, `#planHiveMove:156-246` (upsert at `:236-240`); `src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBees:61-62,87`.
**Evidence (verified):** seed-1 probe: after `accept_contract`, `place B-001` → `STAND_PLAN_REQUIRED` with `enablingTool:'manage_bees'`, `argument:'standPlanId'`, reason naming `plan_move`; `plan_move(...)` → OK with `standPlanId HMP-0-1-1`; retry `place` → OK with `movePlanId`, `moveCostCents 990`, `colonyStressHealthLoss 1`. `requireStandPlan:135-137` also accepts a matching `hiveMovePlans[].id`.
**Fix:** none. Consider advertising `plan_move` in the tool description (HF-19).

### HF-3 — Two rationed input orders on one day crash — FIXED
**Where:** `src/farmbench/tools/registry/inputs.ts` (`uniqueNoticeId` wrapping), `src/farmbench/core/ids.ts#uniqueNoticeId`.
**Evidence (verified):** seed-1 morning with `order_input sugar-syrup` and `order_input mite-treatment` → both OK; two distinct ETA notices; subsequent `end_phase`/`end_day` succeeded.
**Fix:** none.

## High

### HF-4 — Calibrated apiary values are still mostly dead code — still-open (partly fixed)
**Where:** `src/farmbench/engine/calibrated-livestock.ts#APIARY_BLOOM_CALENDAR:251-280`, `#CALIBRATED_APIARY:283-294`, `#surplusHoneyRevenueCentsPerHive:297-310`, `#apiaryWinterSurvivors:313-320`; `src/farmbench/engine/bees.ts:3-8,391-400`.
**Evidence:** `apiaryBloomActive(day)` now consumes `APIARY_BLOOM_CALENDAR`, but its only callers are `apiaryAlerts` (`bees.ts:525`) and observation `inBloom` (`observe.ts:738`). `createApiarySystem` gates nectar on catalog days 60–240 (`bees.ts:625-627,744-753`). `apiaryWinterSurvivors`, `surplusHoneyRevenueCentsPerHive`, `winterLossPct`, `surplusHoneyLbPerHivePerYear` and the 6,500–9,000¢ pollination band have no consumers. Live values come from `src/farmbench/catalog/data/apiary/apiary.json` (`daily_nectar_flow_kg:0.08`, `pollination_fee_cents_per_colony:5000`). Seed-1 offer was 4,682¢/hive; four-hive harvest was 90 lb versus a calibrated 220–300 lb surplus band.
**Fix:** wire the constants into `createApiarySystem` (bloom-calendar nectar gating, winter survivors at the spring transition, calibrated fee in `registry-apiary-contracts.ts#nextPollinationOffer`) and into `get_apiary_quality` as a target-band readout; otherwise remove the "calibrated values are live" claim from `lat.md/livestock.md#Apiary`.

### HF-5 — No apiary data or alerts in observations — FIXED
**Where:** `src/farmbench/engine/observe.ts#ApiaryObservation:209`, `Observation.apiary:504`, apiary slice `:725-739`, `apiaryAlerts` spread `:931`; `src/farmbench/engine/bees.ts#apiaryAlerts:513-592`.
**Evidence (verified):** seed-1 post-establishment observation contained `apiary[0]` with all health/mite/feed/withdrawal/standing/placement/`inBloom` fields, `alerts` starting with `apiary:queen:B-002` and `apiary:feed:*`, and `opportunities[0].id === 'bees'`.
**Fix:** none.

### HF-6 — Pollination contracts pay without delivering pollination — still-open (partly fixed)
**Where:** `src/farmbench/engine/bees.ts#createApiarySystem:964-1020`; `src/farmbench/tools/livestock/registry-apiary-contracts.ts#accept_contract:121-190`.
**Evidence:** settlement now requires a seam field with a `cropStand` and `pollinationSensitivity > 0` for full fee (`:973-989`), and records `pollinationDelivered`. But `accept_contract` has no `fieldId`, and the no-delivery branch is HF-16's crash rather than a legal booking fee. Delivering requires a planted crop and a hired operator, both effectively outside the apiary-only persona.
**Fix:** see HF-16 plus add `fieldId` to contract acceptance and default `planHiveMove.forageTarget` from it.

### HF-7 — Bee watering is a functional no-op — still-open
**Where:** `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesWater:343-375`; `src/farmbench/engine/bees.ts#ColonyState.waterL:35`, `#createApiarySystem:595-1113`.
**Evidence:** the only `waterL` references in `src/` are the type, the `inspect` display (`registry-livestock-bees.ts:51`) and the writer (`bees-actions.ts:364-368`). No engine system reads it; winter consumption uses `honeyKg` then `syrupReserveKg` (`bees.ts:861-885`).
**Fix:** consume `waterL` in `createApiarySystem` as a per-tick water reserve with a health/nectar penalty when empty, and publish it in `ApiaryObservation`.

### HF-8 — Harvest-adjacent actions are advisories — partly fixed
**Where:** `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesGrade:1117-1143`, `#manageBeesExtraction:1145-1225`, `#manageBeesStorage:1227-1285`, `#manageBeesForage:1287-1334`.
**Evidence (verified):** `extraction {quantityKg:5}` charged 1,800¢ and the observation cash fell by exactly 1,800¢; without `quantityKg` the handler returns `note:'advisory only'`. `storage` posts `storageCostCents` when the oversupply helper produces one. `grade` and `forage` still return the original state.
**Fix:** mark `grade`/`forage` read-only in the registry and rename their descriptions, or persist a dated quality/forage record that harvest reads. Document `quantityKg` as the mutating form of `extraction` in `manage_bees`.

### HF-14 — Bees profit lever truncated out of `get_observation` — FIXED
**Where:** `src/farmbench/engine/profit-opportunities.ts#opportunityRelevance:431-432`, `#visibleProfitOpportunities:481-495`; `src/farmbench/engine/observe.ts:43,1142-1149`.
**Evidence (verified):** with an apiary present, `get_observation.opportunities` began with `bees` (then `poultry`, `crop`, `livestock_processing`), because relevance 35 outranks every other active lever. The 4-item slice now favours newly active domains rather than catalog order.
**Fix:** none.

### HF-15 — No profitability floor / fixed-cost calibration — still-open
**Where:** `agent-readiness/implementation-status.md#Remaining work that needs external data or a design decision`; `README.md:3-7`; `src/farmbench/catalog/data/apiary/apiary.json`.
**Evidence (verified):** opening NAV 26,586,000¢; seed-1 4-hive no-contract year harvested 90 lb, sold 45,000¢ grade A, closed at 21,176,107¢ (−5,409,893¢); processing-grade parallel run closed at 21,142,441¢. Honey revenue cannot cover hive capital, supplies, extraction labour and farm-wide overhead. The shipped calibrated surplus band is unused (HF-4).
**Fix:** requires external agronomic/economic data for defensible replacement costs, yields and fixed-cost allocation; document apiary-only as non-profitable until then. Do not add an arbitrary local constant.

## Medium

### HF-9 — Grade reaches cash; oversupply/carryover still advisory — partly fixed
**Where (fixed):** `src/farmbench/tools/livestock/registry-apiary-harvest.ts:160-181,265` (grade persisted on lot and colony, applied to value); `src/farmbench/tools/livestock/registry-livestock-sales.ts:109-122,224-251` (grade reaches cash).
**Where (open):** `src/farmbench/engine/bees.ts#resolveHoneyOversupply:258-305`; `src/farmbench/tools/livestock/registry-apiary-upkeep.ts#honeyStorageEconomics:278-309`; `registry-livestock-sales.ts:548-554`.
**Evidence:** `discountCents` (25% share) is only reported by `storage`; the sale posting uses grade and standing multipliers but no oversupply discount. Carryover `storageCostCents` is posted only when `manage_bees storage` is explicitly called with the relevant inputs.
**Fix:** persist the oversupply outcome on the honey lot and post both cost components at sale when carryover actually occurs.

### HF-10 — Buyer standing is still partly self-reported — partly fixed
**Where:** `src/farmbench/engine/bees.ts#derivedApiaryBuyerStanding:140-171`, settlement persistence `:1024-1031`; `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesStanding:1336-1385`; `registry-livestock-sales.ts:463-501`.
**Evidence (verified):** default `standing` response reported `source:'settled contracts and residue history'`, `persisted:0`, score 54 / `watch` (100 lb cap). The handler still accepts caller counters (`:1348-1369`) and persists them to every colony, which then changes the sale cap and +6% preferred premium.
**Fix:** remove the override branch or make it a read-only advisory that never writes colony state.

### HF-11 — Misleading reads — FIXED
**Where:** `src/farmbench/tools/registry/foundation.ts#apiaryQuality:262-307`; `src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBees:35-55`.
**Evidence (verified):** `get_apiary_quality({colonyId:'B-001'})` returned only B-001 with health, population, honey, mites, grade, standing, extraction, chain audit, feed ETA and withdrawal fields; `inspect {colonyId:'B-001'}` filtered and added a `condition` block.
**Fix:** none.

### HF-17 — Honey grade is applied twice at sale — NEW
**Where:** `src/farmbench/tools/livestock/registry-apiary-harvest.ts:174-181,206,265`; `src/farmbench/tools/livestock/registry-livestock-sales.ts#honeyQualityMultiplier:109-122`, `#sellLivestockProduct:221-251,548-554`; `src/farmbench/engine/market-sale-paths.ts#gradeMultiplier:197`.
**Evidence (verified):** harvest already values the lot at `0.4` for processing (18,000¢ for 90 lb). Sale then multiplies catalogue base (45,000¢) by `productQualityMultiplier 0.25` (= clamp(0.4 colony × 0.4 lot, 0.25)) → revenue 11,250¢, below the lot's book value. `honeyGradeMultiplier` in the response is 0.4, so the response itself hides the second multiplier.
**Impact:** processing honey is over-discounted and revenue disagrees with inventory book value; the published grade table is not the effective price.
**Fix:** pick one owner of the multiplier. Prefer valuing the lot at base price at harvest and applying `gradeMultiplier` once at sale, or sell at `lot.valueCents` and drop both honey multipliers from `productQualityMultiplier`. Add a test asserting `revenueCents === lot.valueCents` modulo transaction friction.

## Low

### HF-12 — `sell_product` omits `channel` — FIXED
`channel` is present in the exported schema and the `spot`/`auction` branches are reachable (`registry-livestock-sales.ts:172-208`). No fix required.

### HF-13 — Placement-factor fallback differs between `place` and `reposition` — FIXED
Both call `apiaryPlacementFactor` (`src/farmbench/engine/bees.ts:54-62`) with `context.catalog.apiary.colony.near_bloom_placement_factor`; probe `place near_bloom` → 1.15. No fix required.

### HF-18 — `get_bee_treatment_guard` ignores live state — NEW
**Where:** `src/farmbench/tools/livestock/bees.ts:7-22`.
**Evidence:** `forcedTreatmentCondemnsLot(input['supersOn'] === true)` is a pure function of the caller's argument; no `state.apiary` read. The real supers/withdrawal rule is enforced separately in `manageBeesTreat` (`bees-actions.ts:409-423,494-514`).
**Fix:** derive `supersOn` from colonies with `honeyKg > 0` and include active withdrawal/treatment status in the response; keep the caller argument only as an optional override.

### HF-19 — `manage_bees` description omits routed actions — NEW
**Where:** `src/farmbench/tools/livestock/apiary.ts:38-39`.
**Evidence:** description lists inspect/establish/place/split/feed/treat/requeen/harvest/offers/accept_contract but not `water`, `reposition`, `grade`, `extraction`, `storage`, `forage`, `standing`, `plan_move` or `stand_upkeep`. The stand-plan error now names `plan_move`, partially mitigating the gap.
**Fix:** enumerate all routed actions in the description and note that `extraction` needs `quantityKg` to mutate and `standing` is derived unless explicitly overridden.

## Cross-cutting state that is not a factor for this scenario

- The honey lot is minted directly with `productId:'honey_extracted'` in `registry-apiary-harvest.ts:257-267`; it does not travel through `collect`, so the historical per-species `productUnits` pool issue does not apply.
- Honey is absent from `food-safety.ts#RESIDUE_TESTED_PRODUCTS:14-24`; residue enforcement is upstream through treatment withdrawal and condemnation, which is internally consistent.
- Duplicate notices, caller-trusted pricing, unbalanced postings and the water-date invariant are all fixed repo-wide and were not re-broken by apiary code in this pass.
- `lat.md/` was not modified: no source or implemented functionality changed. `lat check` was run at the end of the audit per the post-task checklist; it returns no diagnostics in this environment, as in prior audits.

## Validation notes

- `lat search` was not used as a grounding substitute; all non-test `lat.md/*.md` docs and `README.md` were read directly, plus `agent-readiness/implementation-status.md` and `CHANGELOG.md` for current-state context.
- All cited source lines were read in the current tree. Probes used `/workspace/.tools/bun` with workdir `/workspace/farmer-bench` and the public dispatcher only; no live model provider was invoked.
- Only files under `agent-readiness-v3/honey-farmer/` were written.
