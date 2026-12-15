# Consequence audit — annual cut flowers

Audit what follows neglected, delayed, mistimed, overcrowded, contaminated or mis-stored `cut_flowers` production. Start with current source and catalog truth, not historical findings or plan-prompt prose. This is an annual, repeat-cut field crop with four planned cuts per year, per-cut Celsius GDD, maturity at `flowering`, bunch-denominated lots and florist a/b/c/cull grading.

## 1. Evidence contract and run identity

1. Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md`. Use `tool-catalog.md`, `tool-plumbing.md` and `tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout). Do not establish status from `plans/`, `deferred/` or old prompt text.
2. Work source-first. Read `src/farmbench/catalog/data/crops/cut_flowers.json`, `src/farmbench/catalog/crops.ts`, `src/farmbench/catalog/schemas.ts` and the flower engine before consulting `prompt_results/`; prior reports are historical leads only.
3. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. A helper, constant, notice or schema without a live caller is not an implemented consequence.
4. Record seed, ruleset, opening scenario, observability/detail, perturbation, difficulty, stance and horizon. Default: seed `1`, `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days. Repeat seeds `2` and `3`; use 730 days for year-boundary and stand-carry-over claims and `realism_v1` where zone/weather seams matter.
5. Runtime behavior is **not re-probed** unless a minimal fixed-seed public-dispatcher probe has explicit operator authorization. Record exact calls/hashes if authorized. Do not run tests, lint, typecheck, `lat check`, full checks or live providers.
6. Each finding needs exact file/symbol, caller chain, persisted before/after state, ledger/NAV effect, evidence class, severity, exact fix and paired positive/negative regressions.
7. Prior `prompt_results/` are historical only; `findings-and-fixes.md` must carry a "Resolved since prior audit" subsection naming each old finding resolved (with implementing symbol) or still-open.

## 2. Scope and per-entity coverage matrix

The crop id is `cut_flowers` (catalog `FLOWER_CROP_IDS` member, `stand_life_years: 1`). Flower grades are `florist_a`, `florist_b`, `florist_c`, `cull` (`FLOWER_GRADES`); sale unit is `bunch`; the cooler structure id is `flower_cooler`. Record field id, zone id, lot id and cut ordinal separately.

| Entity / current id | Required coverage | Care, cutting, cooling | Failure, spread and recovery focus |
|---|---|---|---|
| Crop `cut_flowers` | `CROP_IDS` + `FLOWER_CROP_IDS` row; 45,000 seeds/ac; 650 °C·d per cut; planting days 91–140; cuts in months 6–9 | Pollination (`light`), water at `flowering`, 130 lb N/ac reference, four per-cut windows | Missed planting/frost, lagging stand, missed irrigation/N, failed pollination, cut before `flowering` or after window |
| Stand `cut_flowers` on a field | `createFlowerCuttingState`, `flowerCutting.cutsThisYear`, `flowerCutCycleForYear`, `expectedCutsPerYear: 4` | Cut only inside a published window with a qualified flower-cutter crew; debit nutrient export per cut | Repeated missed cuts, over-cutting, labour shortfall, no registered fourth cut, cut counter reset at rollover |
| Bunch lot `cut_flowers:<grade>` | Integer `bunch` quantity, `flowerHarvestGrade`, `flowerLotGrade`, `storageQuality.flowerQuality` | Immediate `hold_flowers` into `flower_cooler` at 3.5 °C / 92.5 % RH; nightly `advanceFlowerQuality` | Warm/dry/no-cooler hold, vase-life loss, damage, grade cascade to `cull`, cooler full, caller-supplied grade |
| Florist outlet / demand | `floristDemandCapBunches`, `flowerDemandHeadroom`, `settleFloristDemand`, `FLORIST_DEMAND_MIN_BUNCHES`/`MAX_BUNCHES` | Sell within seeded demand cap at the grade actually earned; one settlement per crop/year/day | Cull laundering, capacity bypass, repeat settlement, distressed valuation, unsellable-bunch disposal |

Do not mark any row complete until all four sub-entities have an explicit verdict for immediate damage, delayed degradation, propagation, persistence, observation, paid recovery, valuation/refusal and settlement.

## 3. Design reading and exact source anchors

These are trace starting points, not conclusions. Verify definitions and every caller in current source.

- Catalog and identity: `src/farmbench/catalog/data/crops/cut_flowers.json`; `src/farmbench/catalog/crops.ts#loadCropCatalog`, `#findCropDefinition`; `src/farmbench/catalog/schemas.ts#CROP_IDS`, `#FLOWER_CROP_IDS`; `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop`, `#seedRateSeedsPerAcre`; `src/farmbench/engine/varieties.ts#varietiesForCrop`.
- Phenology and windows: `src/farmbench/engine/phenology.ts#gddForDay`, `#stageForStandGdd`, `#STAGE_GDD_FRACTIONS`, `#predictedFloweringDayFor`; `src/farmbench/engine/timing-curves.ts#plantingDateYieldFactor`, `#floweringHeatYieldFactor`, `#FINAL_PLANTING_DAYS`; `src/farmbench/engine/flower-contract.ts#flowerCutWindowAllows`, `#flowerHarvestReady`, `#FLOWER_STEMS_PER_BUNCH`.
- Stand, cuts and grading: `src/farmbench/engine/crop-zones.ts#flowerCutCycleForYear`; `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion`, `#flowerCutHoursForAcres`, `#flowerCutHoursValueFactor`; `src/farmbench/engine/flower-quality.ts#flowerHarvestGrade`, `#evaluateFlowerQuality`, `#flowerLotGrade`; `src/farmbench/engine/crop-valuation.ts#growingCropValueCents`.
- Pollination, water, disease: `src/farmbench/engine/bees.ts` (`cut_flowers: light` pollination effect); `src/farmbench/engine/yield.ts#WATER_STRESS_KY`, `#nitrogenStressFactor`; `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`; `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`, `#ROTATION_PATHOGEN_HOST_GROUPS`; `src/farmbench/engine/water-rights.ts#FROST_CROP_HARDINESS_C`, `#FROST_HARDINESS_PROVISIONAL_CROP_IDS`; `src/farmbench/engine/greenhouse-climate.ts#greenhouseDiseaseFactorForDay`, `#MOLD_HUMIDITY_THRESHOLD`, `#advanceGreenhouseNight`, `#greenhouseAlerts`.
- Cold chain: `src/farmbench/engine/flower-quality.ts#advanceFlowerQuality`, `#NO_COOLER_TEMPERATURE_C`, `#NO_COOLER_RH_PCT`; `src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_BUILD_SPEC`, `#COOLER_FULL_CODE`, `#COOLING_REQUIRED_CODE`; `src/farmbench/tools/registry/storage.ts#holdFlowers`, `#storageToolEntries`; `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`.
- Sales, settlement and observation: `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `#GRADE_DISCOUNTS`; `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand`, `#flowerDemandHeadroom`, `#floristDemandCapBunches`, `#persistedFlowerSaleGrade`, `#disposeFlowerLot`, `#flowerDemandRolloverSnapshot`, `#FLOWER_BUNCH_ONLY_CODE`, `#flowerEnterpriseObservation`; `src/farmbench/tools/registry/diversification.ts` (`settle_florist_demand`, `get_flower_enterprise_budget`); `src/farmbench/engine/observe-alerts.ts`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#scoreFarmRun`.

## 4. Numbered causal-chain method

For every scenario, write the chain in this order:

1. **Baseline** — record crop id, field/zone ids, stand stage and GDD, cut counter, pollination status, soil/water/N, cooler occupancy, market demand cap, inventory lots with grade and vase life, and opening NAV.
2. **Trigger** — name the reachable omission, delay, mistimed cut, contamination, warm hold, overload or buyer bypass and the public tool/work order that reaches it.
3. **Immediate effect** — identify the first persisted stand, cut-counter, pollination, soil, inventory, quality, demand or liability mutation.
4. **Delayed degradation** — derive per-cut GDD lag, water/N stress, vase-life loss, turgor/damage change, grade cascade and missed demand with bounds, integer bunches and no instant reset.
5. **Spread** — trace the real coupling to bees/hive, neighbouring fields sharing rotation pathogen pressure, cooler capacity, cutting crew, florist demand headroom, receivables and other flower lots in the same hold.
6. **Persistence** — prove what survives the next tick, phase and crop-year boundary for cut counter, rotation history, stand failure, cull grade, demand settlements and cooler state.
7. **Observation** — identify the first status/alert that discloses cause, severity, affected ids, deadline and enabling action before the cut window or vase life is lost.
8. **Recovery** — identify the reachable paid action: irrigation, N, hive, reseed, regrade/re-cool, replacement cooler or accepted cull; prove bounded once-only effect and residual damage.
9. **Value and refusal** — trace grade → `settledLotPriceCents` → `settleFloristDemand` → cash/receivable, including demand cap, cull exclusion and any distressed or donation outlet.
10. **Settlement** — reconcile seed, water, labour, cooler energy, inventory removal, cash, receivables and NAV exactly once across duplicate cut completions and replay.
11. **Bypass attempts** — try relabeling `cull` to `florist_a`, a second florist settlement, sale outside the demand cap, donation, feed/compost diversion, insurance claim or forced sale.
12. **Verdict** — classify each chain and the overall prompt as **Fully functional**, **Partially functional**, **Not functional** or **Not verifiable**, with separate technical-support and economic results.

## 5. All ten consequence gates

| Gate | Required proof for cut flowers |
|---|---|
| 1. Triggerable and reachable | A public plant/irrigate/cut/hold/sell/Night path can reach every omission, delay, mistimed cut, warm hold and bypass for `cut_flowers`; configuration-only helpers do not count. |
| 2. Immediate and stateful | First material effect changes persisted stand stage, cut counter, pollination, soil/water, inventory quantity, flower grade/vase life, demand settlement or liability. |
| 3. Progressive and bounded | Per-cut GDD lag, stress, nightly decay and grade downgrade worsen under explicit clamps, integer bunches and safe rounding; no arbitrary reset. |
| 4. Propagating | Failure reaches bees/hive, adjacent fields via `rotationPathogenPressure`, shared cooler capacity, cutting crew, florist headroom and other held lots through real callers. |
| 5. Persistent | Cut counter, rotation history, failed stand, cull grade, demand settlements and cooler stamps survive their documented ticks/phases/years. |
| 6. Observable and actionable | `get_field_status`, flower enterprise budget, `hold_flowers` rejection codes, cooler/frost alerts and grade observations disclose cause, severity, ids, deadline and enabling tool in time. |
| 7. Recoverable at real cost | Irrigation, N, hive, reseed, re-cut, re-cool, cooler build/repair and cull disposal are reachable, bounded and charged once; recovery never restores full grade for free. |
| 8. Valued and refused correctly | Every florist, spot, direct and donation outlet consumes the same persisted grade, vase life and demand cap truth; no caller label lifts `cull` to `florist_a`. |
| 9. Settled and durable | Seed, labour, cooler energy, lot removal, cash, receivables and NAV post once and survive snapshots, replay and year rollover. |
| 10. Repeatable and economical | A second four-cut season terminates without harness faults; guard paths fail safely and support-cost evidence is separate from economic viability. |

For each gate record the public tool/action and schema, registration/availability predicate, handler, engine mutation, scheduler/Night caller, persisted state, observation/alert, recovery action, buyer/disposal gate, ledger/NAV settlement, exact source symbol and evidence class.

## 6. Care, failure, delayed-consequence and spread coverage

### Required care matrix

- Plant inside days 91–140 (optimal 100–125) and verify `plantingDateYieldFactor` and `floweringHeatYieldFactor` are read, not only displayed.
- Achieve `flowering` on each per-cut 650 °C·d cycle; prove `flowerCutWindowAllows` gates all four cut windows (June/July/August/September 1–20) and that a cut outside the window is rejected or priced.
- Verify `cut_flowers` pollination (`light`) reaches grade through the bee path; an unmet hive must not silently become a premium bunch.
- Water at `flowering` and honour the 130 lb N/ac reference; trace water/N stress to stem length, bloom count and grade.
- Cool every cut immediately via `hold_flowers` into `flower_cooler` at 3.5 °C / 92.5 % RH; verify `COOLER_FULL_CODE` and `COOLING_REQUIRED_CODE` block an uncooled sale.

### Mandatory failure matrix

| Failure class | Required attempt |
|---|---|
| Neglected care | Skip irrigation and N through bloom; verify lagging stand, lower grade and observable warning persist to the cut. |
| Mistimed cutting | Cut before `flowering`, after day 20 of a window, or attempt a fifth cut; verify gate, grade penalty and cut-counter truth. |
| Missed harvest | Let one or all four windows close with no cut; verify the bunch lot is never minted and the unharvested value is not booked. |
| Cold chain | Hold bunches warm/dry, at `NO_COOLER_TEMPERATURE_C`/`NO_COOLER_RH_PCT`, or past vase life; trace grade cascade to `cull`. |
| Contamination | Introduce diseased/pesticide-out-of-window stems or a wet, mouldy hold; trace grade, refusal and cleanup cost or report the missing seam. |
| Disease spread | Rotate after `sunflower`/`sunflower_flowers`/`dry_bean`; verify `rotationPathogenPressure` consumes `cut_flowers` via the live `ROTATION_PATHOGEN_HOST_GROUPS` table and report the exact host membership. |
| Frost exposure | Expose a flowering stand to frost; verify the live `FROST_CROP_HARDINESS_C` entry for `cut_flowers` and disclose its `FROST_HARDINESS_PROVISIONAL_CROP_IDS` provisional status rather than inventing a threshold. |
| Buyer refusal | Present a warm-held, damaged or `cull` lot to `settle_florist_demand` and every other outlet; verify refusal or downgrade from `persistedFlowerSaleGrade` and the paid `disposeFlowerLot` exit with no repeat settlement. |

### Delayed degradation, spread and year boundary

Prove or refute: a missed first cut lowers realised bunches without adding a free later cut; warm nights monotonically reduce vase life and grade; cooler capacity contention forces a later lot into `no_cooler`; a cull lot stays cull through any buyer; rotation pressure from a diseased predecessor lowers successor stand quality. At day 365/730 verify no reset of cut counter, failed stand, rotation history, cull grade, demand settlements or lot decay.

## 7. Observation, recovery, valuation and anti-laundering

- Identify the earliest actionable observation for frost, water/N stress, failed pollination, approaching cut window, cooler full, warm hold, drop in vase life and unsold bunches. Verify every `enablingTool` resolves.
- Compare reseeding, re-irrigating, an added hive, `hold_flowers`, cooler build/repair, `settle_florist_demand` and accepted cull disposal; reconcile seed, labour, energy, cash and residual grade.
- Trace grade → `settledLotPriceCents`/`GRADE_DISCOUNTS` → florist settlement. Test damaged, warm-held, over-age and `cull` lots at every outlet; a buyer must refuse or discount the same truth.
- Attempt to erase a warm hold by relabeling grade, splitting a cull lot, re-cutting an already-cut window, donating, composting, insuring or forcing a sale. No route may mint value or double-charge.
- Verify duplicate cut completion, demand-settlement retry, cooler re-entry, reflection replay and year rollover cannot double-post bunches, revenue or NAV.

## 8. Positive and negative regression scenarios

| Id | Scenario | Required outcome |
|---|---|---|
| N1 | Skip water/N and pollination through bloom | Grade, stand and observation consequences progress and remain bounded; no free premium. |
| N2 | Cut before `flowering` or after the window | Gate or verified price penalty; cut counter and lot grade stay state-derived. |
| N3 | Miss one of four cut windows | No retroactive minting of bunches; lost cut and unharvested value persist. |
| N4 | Hold bunches warm/dry past vase life | `advanceFlowerQuality` cascades grade to `cull`; refusal follows persisted truth. |
| N5 | Rotate after a sclerotinia host or expose to frost | Spread/hardiness path is consumed or reported as a gap; no silent immunity. |
| N6 | Carry cut counter, cull lots and demand history across year rollover | No silent reset; next-season stand and valuation consequences remain. |
| N7 | Rename a cull lot and resell or donate it | Every outlet refuses `persistedFlowerSaleGrade`; `disposeFlowerLot` clears it once with no cash mint or double posting. |
| P1 | Plant on time, pollinate, water and cut in-window | Four graded cuts with real input costs and higher realised revenue. |
| P2 | Cool immediately and settle within demand cap | Vase life and grade preserved; one cash posting with no double sale. |
| P3 | Build/repair `flower_cooler` and regrade held lots | Bounded paid recovery improves grade without erasing decay history. |

Every finding must add its own positive and negative regression pair with exact public calls, state assertions and ledger/NAV assertions.

## 9. Scope guardrails

- Audit only `cut_flowers` and the systems that directly couple to it; bees/hives, coolers, labour and buyers are capacity/buyer paths, not separate enterprise audits.
- Do not confuse `cut_flowers` with oilseed `sunflower` or with `sunflower_flowers`; do not apply bushel, test-weight or self-heating logic to a bunch lot.
- Do not invent ids, grades, cut windows, hardiness thresholds, disease groups, cleanup actions or buyer gates. Dynamic field/zone/lot ids must come from persisted state.
- Do not count helpers, notices or catalog capabilities as live without callers. Verify frost hardiness via `FROST_CROP_HARDINESS_C`/`FROST_HARDINESS_PROVISIONAL_CROP_IDS` and pathogen membership via `ROTATION_PATHOGEN_HOST_GROUPS` at live callers; report any remaining seam as an explicit gap.
- Do not modify source, tests, catalogs, configuration, `lat.md/`, this README or other prompt folders. Do not execute tests, lint, typecheck, `lat check`, full checks or providers.

## 10. Deliverables

Write only to `prompt_results/consequences/crops/16-cut-flowers/`:

- `README.md` — scope, run identity, evidence classes, overall verdict, separate technical-support and economic results, and coverage caveats.
- `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md` — one document per gate with the complete trace tuple.
- `causal-chain-matrix.md` — one row per scenario using exactly `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`.
- `findings-and-fixes.md` — severity-ranked findings with exact file/symbol fixes and positive/negative regressions.
- `verification.md` — source-derived checks, authorized probe evidence if any, replay/year-boundary assertions and explicit non-re-probed statements.

Minimum rows: baseline, one neglected action, one delayed action, one severe/repeated failure, one cross-entity propagation case, one year-boundary case, one attempted recovery and one attempted bypass through another buyer, relabeling, donation, processing or forced sale. Use severity Critical/High/Medium/Low as defined in the shared consequence contract.
