# Consequence audit — ornamental sunflower cut stems

Audit what follows neglected, delayed, mistimed, unpollinated, crowded or mis-stored `sunflower_flowers` production. Start with current source and catalog truth, not historical findings. This is a distinct annual cut-flower crop, never the oilseed `sunflower`: three cuts per year, per-cut Celsius GDD, `fs25_boosted` pollination, stem/bunch units and florist a/b/c/cull grading.

## 1. Evidence contract and run identity

1. Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md`. Use `tool-catalog.md`, `tool-plumbing.md` and `tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout). Do not establish status from `plans/`, `deferred/` or old prompt text.
2. Work source-first. Read `src/farmbench/catalog/data/crops/sunflower_flowers.json`, `src/farmbench/catalog/crops.ts`, `src/farmbench/catalog/schemas.ts` and the flower/rotation engine before `prompt_results/`; prior reports are historical leads only.
3. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. A helper, constant, notice or schema without a live caller is not an implemented consequence.
4. Record seed, ruleset, opening scenario, observability/detail, perturbation, difficulty, stance and horizon. Default: seed `1`, `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days. Repeat seeds `2` and `3`; use 730 days for year-boundary claims and `realism_v1` where zone/weather/pollination seams matter.
5. Runtime behavior is **not re-probed** unless a minimal fixed-seed public-dispatcher probe has explicit operator authorization. Record exact calls/hashes if authorized. Do not run tests, lint, typecheck, `lat check`, full checks or live providers.
6. Each finding needs exact file/symbol, caller chain, persisted before/after state, ledger/NAV effect, evidence class, severity, exact fix and paired positive/negative regressions.
7. Prior `prompt_results/` are historical only; `findings-and-fixes.md` must carry a "Resolved since prior audit" subsection naming each old finding resolved (with implementing symbol) or still-open.

## 2. Scope and per-entity coverage matrix

The crop id is `sunflower_flowers` (catalog `FLOWER_CROP_IDS` member, `stand_life_years: 1`, `fs25_boosted` pollination). Grades are `florist_a`, `florist_b`, `florist_c`, `cull` (`FLOWER_GRADES`); sale unit `bunch`; cooler id `flower_cooler`. Never collapse this crop into oilseed `sunflower`.

| Entity / current id | Required coverage | Care, cutting, cooling | Failure, spread and recovery focus |
|---|---|---|---|
| Crop `sunflower_flowers` | `CROP_IDS` + `FLOWER_CROP_IDS` row; 18,000 seeds/ac; 720 °C·d per cut; base 6.7 °C / upper 38 °C; planting days 121–166 | `fs25_boosted` hive, water at `flowering`, 95 lb N/ac reference, three cut windows (July/August/September 5–25) | Missed hive, heat/hail/wind, missed irrigation/N, cut outside bloom window, alias to oilseed bushel/test weight |
| Stand `sunflower_flowers` on a field | `createFlowerCuttingState`, `flowerCutting.cutsThisYear`, `flowerCutCycleForYear`, `expectedCutsPerYear: 3` | Straight-stem management, cut only in-window with a crew-operable flower cutter, nutrient export per cut | Lodging, thin stand, over-cutting, labour shortfall, missing third cut, cut counter reset at rollover |
| Bunch lot `sunflower_flowers:<grade>` | Integer `bunch` quantity, `flowerHarvestGrade`, `flowerLotGrade`, `storageQuality.flowerQuality`, 8 stems/bunch | Immediate `hold_flowers` into `flower_cooler` at 3.5 °C / 92.5 % RH; nightly `advanceFlowerQuality` | Warm/dry/no-cooler hold, vase-life loss, turgor and damage, grade cascade to `cull`, caller grade claim |
| Rotation / florist outlet | `ROTATION_PATHOGEN_HOST_GROUPS` `sclerotinia` shared with `sunflower`/`dry_bean`; `floristDemandCapBunches`, `settleFloristDemand` | Sell inside seeded demand cap at the grade earned; one settlement per crop/year/day | Sclerotinia carry-over, cull laundering, repeat settlement, sale outside cap, unsellable-stem disposal |

Do not mark any row complete until all four sub-entities have an explicit verdict for immediate damage, delayed degradation, propagation, persistence, observation, paid recovery, valuation/refusal and settlement.

## 3. Design reading and exact source anchors

These are trace starting points, not conclusions. Verify definitions and every caller in current source.

- Catalog and identity: `src/farmbench/catalog/data/crops/sunflower_flowers.json`; `src/farmbench/catalog/crops.ts#loadCropCatalog`, `#findCropDefinition`; `src/farmbench/catalog/schemas.ts#CROP_IDS`, `#FLOWER_CROP_IDS`; `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop`, `#seedRateSeedsPerAcre`; `src/farmbench/engine/varieties.ts#varietiesForCrop`.
- Phenology and bloom: `src/farmbench/engine/phenology.ts#gddForDay`, `#stageForStandGdd`, `#predictedFloweringDayFor`; `src/farmbench/engine/timing-curves.ts#plantingDateYieldFactor`, `#floweringHeatYieldFactor`, `#FINAL_PLANTING_DAYS`; `src/farmbench/engine/flower-contract.ts#flowerCutWindowAllows`, `#flowerHarvestReady`, `#FLOWER_STEMS_PER_BUNCH`.
- Pollination, stand and grading: `src/farmbench/engine/bees.ts` (`sunflower_flowers: fs25_boosted`); `src/farmbench/engine/crop-zones.ts#flowerCutCycleForYear`; `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion`, `#flowerCutHoursForAcres`, `#flowerCutHoursValueFactor`; `src/farmbench/engine/flower-quality.ts#flowerHarvestGrade`, `#evaluateFlowerQuality`, `#flowerLotGrade`.
- Disease and weather: `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`, `#sclerotiniaTimingGrade`, `#ROTATION_PATHOGEN_HOST_GROUPS`, `#advanceStoredCropQuality`; `src/farmbench/engine/yield.ts#WATER_STRESS_KY`, `#nitrogenStressFactor`; `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`; `src/farmbench/engine/water-rights.ts#FROST_CROP_HARDINESS_C`, `#FROST_HARDINESS_PROVISIONAL_CROP_IDS`; `src/farmbench/engine/greenhouse-climate.ts#greenhouseDiseaseFactorForDay`, `#MOLD_HUMIDITY_THRESHOLD`, `#advanceGreenhouseNight`.
- Cold chain: `src/farmbench/engine/flower-quality.ts#advanceFlowerQuality`, `#NO_COOLER_TEMPERATURE_C`, `#NO_COOLER_RH_PCT`; `src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_BUILD_SPEC`, `#COOLER_FULL_CODE`, `#COOLING_REQUIRED_CODE`; `src/farmbench/tools/registry/storage.ts#holdFlowers`, `#storageToolEntries`.
- Sales and settlement: `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `#GRADE_DISCOUNTS`; `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand`, `#flowerDemandHeadroom`, `#floristDemandCapBunches`, `#persistedFlowerSaleGrade`, `#disposeFlowerLot`, `#flowerDemandRolloverSnapshot`, `#FLOWER_BUNCH_ONLY_CODE`, `#flowerEnterpriseObservation`; `src/farmbench/tools/registry/diversification.ts` (`settle_florist_demand`, `get_flower_enterprise_budget`); `src/farmbench/engine/observe-alerts.ts`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#scoreFarmRun`.

## 4. Numbered causal-chain method

For every scenario, write the chain in this order:

1. **Baseline** — record crop id, field/zone ids, stand stage and GDD, cut counter, hive status, soil/water/N, cooler occupancy, demand cap, inventory lots with grade and vase life, and opening NAV.
2. **Trigger** — name the reachable omission, delay, mistimed cut, unpollinated bloom, contamination, warm hold or buyer bypass and the public tool/work order that reaches it.
3. **Immediate effect** — identify the first persisted stand, cut-counter, pollination, soil, inventory, grade, demand or liability mutation.
4. **Delayed degradation** — derive bloom heat/lodging loss, water/N stress, vase-life loss, grade cascade and missed demand with bounds, integer bunches and no instant reset.
5. **Spread** — trace real coupling to the hired hive, predecessor `sunflower`/`dry_bean` sclerotinia pressure, adjacent fields, shared cooler, cutting crew, florist headroom and other held lots.
6. **Persistence** — prove what survives the next tick, phase and crop-year boundary for cut counter, rotation history, failed stand, cull grade, demand settlements and cooler state.
7. **Observation** — identify the first status/alert disclosing cause, severity, affected ids, deadline and enabling action before bloom window or vase life is lost.
8. **Recovery** — identify the reachable paid action: hive, irrigation, N, reseed, re-cool, cooler repair or accepted cull; prove bounded once-only effect and residual damage.
9. **Value and refusal** — trace grade → `settledLotPriceCents` → `settleFloristDemand` → cash/receivable, including demand cap, cull exclusion and any distressed or donation outlet.
10. **Settlement** — reconcile hive, seed, labour, cooler energy, lot removal, cash, receivables and NAV exactly once across duplicate cut completions and replay.
11. **Bypass attempts** — try an oilseed bushel/test-weight conversion, relabel `cull` to `florist_a`, a second settlement, sale outside cap, donation, feed diversion, insurance or forced sale.
12. **Verdict** — classify each chain and the overall prompt as **Fully functional**, **Partially functional**, **Not functional** or **Not verifiable**, with separate technical-support and economic results.

## 5. All ten consequence gates

| Gate | Required proof for ornamental sunflowers |
|---|---|
| 1. Triggerable and reachable | A public plant/hive/irrigate/cut/hold/sell/Night path reaches every omission, delay, unpollinated bloom, mistimed cut, warm hold and bypass; helpers do not count. |
| 2. Immediate and stateful | First material effect changes persisted stand stage, cut counter, pollination, soil/water, inventory, grade/vase life, demand settlement or liability. |
| 3. Progressive and bounded | Per-cut GDD lag, heat/lodging stress and nightly decay worsen under explicit clamps, integer bunches and safe rounding; no arbitrary reset. |
| 4. Propagating | Failure reaches hive, sclerotinia rotation group, adjacent fields, cooler capacity, cutting crew, florist headroom and other lots through real callers. |
| 5. Persistent | Cut counter, rotation history, failed stand, cull grade, demand settlements and cooler stamps survive their documented ticks/phases/years. |
| 6. Observable and actionable | Field status, flower budget, `hold_flowers` rejection codes, cooler/frost alerts and grade observations disclose cause, severity, ids, deadline and enabling tool in time. |
| 7. Recoverable at real cost | Hive, irrigation, N, reseed, re-cut, re-cool, cooler build/repair and cull disposal are reachable, bounded and charged once without free full-grade restoration. |
| 8. Valued and refused correctly | Every florist/spot/direct/donation outlet consumes the same grade, vase life and demand cap truth; no bushel or 25¢/lb oilseed conversion and no caller label lift. |
| 9. Settled and durable | Hive, seed, labour, cooler energy, lot removal, cash, receivables and NAV post once and survive snapshots, replay and year rollover. |
| 10. Repeatable and economical | A second three-cut season terminates without harness faults; guard paths fail safely and support-cost evidence is separate from economic viability. |

For each gate record the public tool/action and schema, registration/availability predicate, handler, engine mutation, scheduler/Night caller, persisted state, observation/alert, recovery action, buyer/disposal gate, ledger/NAV settlement, exact source symbol and evidence class.

## 6. Care, failure, delayed-consequence and spread coverage

### Required care matrix

- Plant inside days 121–166 (optimal 130–150) and verify `plantingDateYieldFactor` and `floweringHeatYieldFactor` are live; a late planting must not silently fit three cuts.
- Reach `flowering` on each 720 °C·d cycle; verify `flowerCutWindowAllows` gates all three windows (5–25 of July/August/September).
- Verify `fs25_boosted` pollination reaches stem/bloom grade through the bee path; an unpaid or failed hive must not become a premium stem lot.
- Water at `flowering`, honour 95 lb N/ac and manage stand density for straight stems; trace water/N stress and lodging to grade.
- Cool every cut via `hold_flowers` into `flower_cooler`; verify `COOLER_FULL_CODE` and `COOLING_REQUIRED_CODE` prevent an uncooled sale.

### Mandatory failure matrix

| Failure class | Required attempt |
|---|---|
| Neglected care | Skip hive, water and N through bloom; verify grade and stand loss with observable warnings persisted to cut. |
| Mistimed cutting | Cut before bloom, after day 25, or attempt a fourth cut; verify gate, grade penalty and cut-counter truth. |
| Missed harvest | Let one or all three windows close with no cut; verify no bunch lot is minted and no unharvested value is booked. |
| Cold chain | Hold stems warm/dry or past vase life; trace `advanceFlowerQuality` grade cascade to `cull` and refusal. |
| Contamination | Introduce diseased, mildewed or residue-contaminated stems; trace grade, refusal, cleanup cost or report the missing seam. |
| Disease spread | Rotate after `sunflower` or `dry_bean` and verify `rotationPathogenPressure` with `sclerotiniaTimingGrade` consumes `sunflower_flowers` sclerotinia pressure; verify it cannot silently alias to bushel logic. |
| Frost/heat exposure | Expose bloom to frost, hail or extreme heat; verify the live `FROST_CROP_HARDINESS_C` entry for `sunflower_flowers` with its `FROST_HARDINESS_PROVISIONAL_CROP_IDS` disclosure rather than inventing a threshold. |
| Buyer refusal | Present warm-held, lodged or `cull` stems at every outlet; verify refusal/downgrade from `persistedFlowerSaleGrade` and the paid `disposeFlowerLot` exit. |

### Delayed degradation, spread and year boundary

Prove or refute: a missed first cut lowers realised bunches without a free later cut; warm nights monotonically reduce vase life and grade; cooler contention forces a later lot into `no_cooler`; a cull lot stays cull through every buyer; sclerotinia pressure persists across years; `fs25_boosted` pollination gain is real and paid. At day 365/730 verify no reset of cut counter, failed stand, rotation history, cull grade, demand settlements or lot decay.

## 7. Observation, recovery, valuation and anti-laundering

- Identify the earliest actionable observation for frost/heat, water/N stress, unmet pollination, closing cut window, cooler full, warm hold and unsold stems; verify each `enablingTool` resolves.
- Compare hive hire, reseeding, re-irrigating, `hold_flowers`, cooler build/repair, `settle_florist_demand` and accepted cull disposal; reconcile cash, labour, energy and residual grade.
- Trace grade → `settledLotPriceCents`/`GRADE_DISCOUNTS` → florist settlement. Test damaged, warm-held, over-age and `cull` lots at every outlet; each must refuse or discount the same truth.
- Attempt to erase decay by an oilseed conversion, relabeling, lot split, repeat settlement, donation, feed diversion, insurance or forced sale. No route may mint value or double-charge.
- Verify duplicate cut completion, demand retry, cooler re-entry, reflection replay and year rollover cannot double-post bunches, revenue or NAV.

## 8. Positive and negative regression scenarios

| Id | Scenario | Required outcome |
|---|---|---|
| N1 | Skip hive, water and N through bloom | Stem/grade/observation consequences progress and remain bounded; no free premium. |
| N2 | Cut before bloom or after the window | Gate or verified price penalty; cut counter and lot grade stay state-derived. |
| N3 | Miss one of three cut windows | No retroactive minting of bunches; lost cut and unharvested value persist. |
| N4 | Hold stems warm/dry past vase life | `advanceFlowerQuality` cascades to `cull`; all outlets refuse the persisted truth. |
| N5 | Rotate after `sunflower`/`dry_bean` or expose bloom to frost | Sclerotinia pressure and hardiness gap are consumed or reported; no silent immunity. |
| N6 | Carry cut counter, cull lots and demand history across rollover | No silent reset; next-season stand and valuation consequences remain. |
| N7 | Relabel cull stems and resell, convert to oilseed or donate | Every outlet refuses `persistedFlowerSaleGrade`; `disposeFlowerLot` clears once with no bushel conversion, cash mint or double posting. |
| P1 | Hire a hive, plant on time and cut in-window | Three graded cuts with real input costs and higher realised revenue. |
| P2 | Cool immediately and settle within demand cap | Vase life and grade preserved; one cash posting with no double sale. |
| P3 | Build/repair `flower_cooler` and regrade held lots | Bounded paid recovery improves grade without erasing decay history. |

Every finding must add its own positive and negative regression pair with exact public calls, state assertions and ledger/NAV assertions.

## 9. Scope guardrails

- Audit only `sunflower_flowers` and its direct couplings; hives, coolers, labour and buyers are capacity/buyer paths, not separate enterprise audits.
- Keep `sunflower_flowers` strictly distinct from oilseed `sunflower`: no bushels, test weight, self-heating or crush logic on a bunch lot, and no silent alias in `ROTATION_PATHOGEN_HOST_GROUPS` or bee response.
- Do not invent ids, grades, cut windows, hardiness thresholds, disease groups, cleanup actions or buyer gates. Dynamic field/zone/lot ids must come from persisted state.
- Do not count helpers, notices or catalog capabilities as live without callers. Verify frost hardiness via `FROST_CROP_HARDINESS_C`/`FROST_HARDINESS_PROVISIONAL_CROP_IDS` at live callers; report any remaining seam explicitly, especially any oilseed alias.
- Do not modify source, tests, catalogs, configuration, `lat.md/`, this README or other prompt folders. Do not execute tests, lint, typecheck, `lat check`, full checks or providers.

## 10. Deliverables

Write only to `prompt_results/consequences/crops/17-ornamental-sunflower/`:

- `README.md` — scope, run identity, evidence classes, overall verdict, separate technical-support and economic results, and coverage caveats.
- `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md` — one document per gate with the complete trace tuple.
- `causal-chain-matrix.md` — one row per scenario using exactly `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`.
- `findings-and-fixes.md` — severity-ranked findings with exact file/symbol fixes and positive/negative regressions.
- `verification.md` — source-derived checks, authorized probe evidence if any, replay/year-boundary assertions and explicit non-re-probed statements.

Minimum rows: baseline, one neglected action, one delayed action, one severe/repeated failure, one cross-entity propagation case, one year-boundary case, one attempted recovery and one attempted bypass through another buyer, relabeling, donation, processing or forced sale. Use severity Critical/High/Medium/Low as defined in the shared consequence contract.
