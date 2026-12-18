# Findings and fixes - honey humidity and storage

Evidence labels: **source-verified** (read in current `src/`), **committed-artifact**
(tests, baselines or other committed reports), **historical** (previous audit text).
No runtime probe was run: no test, check chain or fixed-seed 365-day season
simulation was executed for this re-audit. Every statement below is a static read.

Severity: **Critical** = core-loop blocker, state corruption or money mint;
**High** = advertised capability dead, materially misleading or economically
exploitable; **Medium** = partial mechanic, hidden state or material agent
friction; **Low** = localized schema/document/helper drift.

## Verification of the prompt's "Current implementation notes (post-remediation)"

- `src/farmbench/engine/bees.ts#colonyWaterHaulCostCents` is present (line 159)
  and used by `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesWater`
  (line 473). **source-verified**
- `src/farmbench/engine/bees.ts#DROUGHT_DEARTH_SEVERITY` is present (line 96) and
  used by the apiary tick (line 1275). **source-verified**
- `src/farmbench/engine/apiary-quality.ts#driftExposureForPlacement` is present
  (line 866) and used by `src/farmbench/tools/registry/foundation.ts#apiaryQuality`
  (line 888) and `src/farmbench/engine/observe-views.ts` (line 4358).
  **source-verified**
- The listed changed files exist. Note that
  `src/farmbench/tools/livestock/registry-livestock-bees-storage.ts` is not in
  the inventory but is where the previous H1/M2 remediation actually lives.
  **source-verified**
- "the profitable storage lens, weather→stored-honey chain, tool route and
  graded storage quality are resolved": the tool route
  (`registry-livestock-bees.ts` 260-261) and the Night weather→storage chain are
  real, and colony storage is graded. **Profitability is not verifiable without a
  run**, and it is contradicted statically by N1/N2 below (honey cannot be sold
  from an apiary-only farm, and a harvested honey lot is refused as untraceable).
  **historical claim, not confirmed**
- "Remaining high-priority caveat: [Medium] `manageBeesStorage` still regrades
  and revalues lots from caller-supplied climate and broadcasts one climate to
  all colonies, and the food-safety residue read still checks a nonexistent
  apiary-level field." **This caveat is stale and does not reproduce on current
  source.** `manageBeesStorage` reads persisted colony fields, echoes caller
  climate keys in `ignoredArgs`, never writes the apiary and returns
  `revaluedLots: 0`; `apiarySaleBlocked` reads the per-entry withdrawal clock and
  the persisted colony residue flag. **source-verified** (see H1/M1/M2 below).

## Resolved since previous audit

- **H1 - `dry_storage` regraded and revalued every honey lot from
  caller-supplied climate - Resolved.**
  `registry-livestock-bees-storage.ts#manageBeesStorage` reads
  `honeyEntry.honeyMoisturePct`/`honeyFloralPurityPct`/`storageTempC`/
  `storageHumidityPct`/`storageDays`/`smokeTaintPct` (lines 34-40), lists every
  caller climate key in `IGNORED_STORAGE_ARGS` and echoes supplied ones as
  `ignoredArgs` (14-26, 92-94, 107), performs no apiary write at all, and returns
  `revaluedLots: 0` (line 104). `tests/unit/runner/apiary-tools.test.ts`
  "reports persisted storage grade without revaluing honey lots" (702-749)
  asserts the lot grade/value are unchanged and the climate keys are ignored
  (**committed-artifact**).
- **M1 - Food-safety residue read consults a non-existent apiary-level hold -
  Resolved.** `src/farmbench/engine/food-safety.ts#apiarySaleBlocked` (1024-1039)
  now derives the hold from `entry.honeyWithdrawalUntilTick` through
  `honeyLotHoldUntilTick`/`lotHoldActive`, plus
  `honeyResidueViolationActive` (1011-1017), which reads the persisted
  `entry.colony.chemicalResidueViolation` flag (with the flattened projection
  field as a caller-shape fallback). No writer-less apiary-level hold remains.
- **M2 - One climate broadcast to all colonies - Resolved.**
  `manageBeesStorage` maps no climate onto any entry; its only mutation is the
  optional carryover-storage ledger posting (59-91). Per-colony climate is
  written only by the Night settlement (`src/farmbench/engine/bees.ts`
  1541-1548).
- **M3 - Storage climate used in settlement is not readable without mutating -
  Partially resolved.** `get_apiary_quality` now publishes `storedGrade`,
  `storageLossPct`, `storageTempC` and `storageHumidityPct`
  (`foundation.ts#apiaryQuality`, 892-895), and `manage_bees action=inspect`
  returns the full entry including `storageDays`
  (`registry-livestock-bees.ts`, 177-200). Still missing from the read-only
  quality tool: `storageDays`, the projected `gradeAfterDays`, and the `issues`
  list; the `storage` action itself does not echo the climate or days it read.

## Still open from previous audit

- **L1 (Low) - Crystallization is a hard step at 90 days below 10 C - Still
  present.** `apiary-quality.ts#dryStorageSuitability` (line 327) and
  `#apiaryStorageQuality` (line 418) both use `tempC < 10 && days > 90`.
  **Fix:** one shared continuous helper, e.g.
  `crystallizedShare = clamp01(((10 - tempC) / 10) * (days / 180))`, fed into
  `honeyGrade` as a fractional crystallization input, used by both call sites.
- **L2 (Low -> Medium, see also N15) - No storage structure or sealing
  requirement - Still present.** Honey storage is plain fields on `ApiaryState`
  (`src/farmbench/engine/bees.ts` 304-309, 541-544). "Storage" is only booked
  capacity on `ApiarySeamState.storageCapacityKg`
  (`registry-apiary-upkeep.ts#manageApiaryUpkeep`, 403-410); there is no honey
  cooler, insulation, sealing or ventilation asset, while `manage_storage`
  provides root-cellar and flower-cooler gates for other products
  (`src/farmbench/tools/registry/storage.ts`). **Fix:** add a honey-storage
  structure with capacity, insulation and a settable holding temperature/RH
  band (or document that apiary storage is intentionally ambient-only).

## New findings

### Critical

#### N1. `sell_product` disappears on an apiary-only farm, taking the only working honey outlet with it

- Evidence: `src/farmbench/tools/registry.ts` lists `sell_product` in
  `LIVESTOCK_ONLY_TOOLS` (1041-1051) and `availableToolsForState` admits it for a
  livestock-less state only when value-added inventory exists (1058-1078).
  `src/farmbench/engine/active-domains.ts#activeDomains` activates `livestock`
  only from a herd (13-15) and `apiary`/`bees` from colonies (16-18), and
  `src/farmbench/runner/dispatcher.ts` builds the run's tool list from
  `availableToolsForState` (line 547). The opening scenario ships one layer
  flock (`scenario.ts` `LIVESTOCK`, 223-237), which masks the defect until the
  apiary-only agent divests the poultry the prompt excludes. The alternative
  apiary sale verbs are dead too: `sell_honey`/`sell`/`trade` are gated in
  `apiary.ts` (28-37) but have no handler in `manageBeesCore`
  (`registry-livestock-bees.ts`, 273-275), and `harvest sell:true` is silently
  ignored by `harvestApiaryHoney`. No direct market channel lists honey, and
  neighbour trade requires a fully complete chain audit
  (`community.ts#neighbourSaleBlock`, 372-395), so no alternative outlet is
  reachable in practice.
- Impact: after divesting the last herd, the agent cannot sell honey at all -
  the final stage of the honey loop is unreachable.
- Fix: in `availableToolsForState`, admit `sell_product` when
  `hasDomain(state, 'apiary')` as well (`tool.name === 'sell_product' &&
  (hasValueAddedInventory || hasDomain(state, 'apiary'))`); route
  `sell_honey`/`sell`/`trade` to the sale handler or reject them with
  `enablingTool: sell_product`; drop or implement the `sell` flag. Add a
  regression that an apiary-only state exposes `sell_product` while an empty
  state still hides it.

#### N2. Harvested honey lots are untraceable, so `sell_product` refuses every honey sale with `TRACEABILITY_INCOMPLETE`

- Evidence: `registry-apiary-harvest.ts#harvestApiaryHoney` mints the lot with
  only `id`, `productId`, `quantity`, `unit`, `valueCents`, `grade` and
  `lotHoldUntilTick` (377-390); it stamps no `origin`, `seedLot`,
  `harvestReport` or `processedFromLotId`. `food-safety.ts#traceabilityComplete`
  (432-455) requires one of those. Honey is residue-tested
  (`food-safety.ts#RESIDUE_TESTED_PRODUCTS`, 17-29), and
  `registry-livestock-sales.ts#sellLivestockProduct` refuses any untraceable
  residue-tested lot (757-771). The committed tests must hand-patch an origin
  onto the honey lot before the sale succeeds
  (`tests/unit/runner/apiary-tools.test.ts`, 52-59) (**committed-artifact**).
- Impact: a honey lot produced by the real tool can never be sold through the
  livestock/markets outlet without test-only state surgery. This alone kills the
  profit stage.
- Fix: in `harvestApiaryHoney`, stamp a real origin on the lot
  (`origin: { herdId: colonyId, day, yearIndex }` plus an apiary marker or a
  `harvestReport`), or exempt `honey_extracted` from the generic traceability
  check in `sellLivestockProduct` because `honeyTradeBlocked` already owns its
  withdrawal and residue lineage. Regression: establish -> evening harvest ->
  `sell_product {product:'honey_extracted', qty:N}` returns `OK` with no test
  patch.

### High

#### N3. The storage exposure clock is a calendar counter, never reset at harvest or when the hive is empty

- Evidence: `apiary-quality.ts#advanceHoneyStorage` (351-387) computes
  `days = day === 1 ? 1 : min(365, storageDays + 1)` and weights the running
  climate average by `days`. `bees-winter-storage.ts#settleApiaryWinterAndStorage`
  runs it every Night for every colony (107-131), while
  `src/farmbench/engine/bees.ts:1541-1548` persists the result.
  `registry-apiary-harvest.ts#harvestApiaryHoney` never resets
  `storageDays`/`storageTempC`/`storageHumidityPct` (297-357), and no other
  writer exists (repository grep for `storageDays`). `dryStorageSuitability`
  then scales loss by `days ** 0.5` (line 323). `lat.md/livestock.md` describes
  the climate as "per-season", but harvest consumes `days` as if it were this
  lot's exposure age.
- Impact: a lot harvested in August is treated as having been stored since
  January. At a typical 66-70% running humidity this alone moves a mid/late
  season lot from A to B/C, regardless of how well the agent managed the hives.
  The crystallization step (`tempC < 10 && days > 90`) also fires in early spring
  because the winter average is cold, not because the current honey was cold for
  90 days.
- Fix: reset the storage clock when honey is harvested (or when `honeyKg`
  reaches 0): in `harvestApiaryHoney`'s apiary map set `storageDays: 0`,
  `storageTempC: undefined`, `storageHumidityPct: undefined` (or carry them on
  the lot and age the lot in inventory). Add a unit regression that a colony with
  200 calendar storage days and a fresh harvest grades as a fresh lot.

#### N4. First-Night storage defaults for moisture and floral purity are persisted as lot quality and never refreshed

- Evidence: `bees-winter-storage.ts#settleApiaryWinterAndStorage` computes
  `honeyMoisturePct = entry.honeyMoisturePct ?? clamp(15 + (ambientHumidity - 50) * 0.08, 14, 24)`
  (119-121) and `honeyFloralPurityPct = entry.honeyFloralPurityPct ?? (blooming ? 92 : bloomActive ? 88 : 80)`
  (122-123), and `bees.ts:1544-1545` writes both back. Once persisted, the `??`
  branch never runs again; the only other writer is
  `registry-apiary-harvest.ts:328`, which re-stamps the same value. No tool or
  test measures honey moisture or floral purity.
- Impact: a colony established outside the nectar season (or on a non-blooming
  field) locks floral purity at 80, which caps every honey grade at B
  (`honeyGrade`: A needs purity >= 90) for the rest of the run. A humid first
  Night can likewise lock moisture high enough to force C/processing forever.
  The anti-caller-forgery intent is correct, but the default has become the
  measurement.
- Fix: keep the persisted field only when it came from a real measurement.
  In `settleApiaryWinterAndStorage`, do not write the default back; recompute
  the default each Night (and at harvest), or add a paid honey-quality lab test
  that stamps moisture/purity. Regression: a colony established on day 1 in
  January still reaches purity 92 at a June harvest.

### Medium

#### N5. Carryover storage economics are not settlement-backed: repeat calls charge the cumulative cost, skipping the tool avoids it, and the oversupply discount is never persisted

- Evidence: `registry-apiary-upkeep.ts#honeyStorageEconomics` (285-325) returns
  `storageCostCents = storedLb * weeksCarried * HONEY_CARRYOVER_STORAGE_CENTS_PER_LB_WEEK`
  from the cumulative `weeksCarried = floor(max storageDays / 7)`.
  `registry-livestock-bees-storage.ts#manageBeesStorage` posts that full amount
  on **every** call with a plain `postLedgerEntry` and no once key (59-91), and
  no Night system ever posts it. Separately, the same outcome's
  `discountCents` is reported but `specialty-contracts.ts#withHoneyOversupplyOnLot`
  has no production caller, so `honeyOversupplyDiscountForSale` (read by
  `markets-specialty.ts:1383-1386`) always sees zero.
- Impact: calling `storage` twice in one phase double-charges cash; calling it
  never means free storage; and because the charge precedes the return, a broke
  agent gets `INSUFFICIENT_FUNDS` instead of the storage readout. The oversupply
  penalty is cosmetic. `lat.md/tool-plumbing.md`
  also claims the carryover read defaults to 650 cents/lb while the code uses
  `CALIBRATED_APIARY.localPriceCentsPerLb` (500).
- Fix: move the carryover charge into the Night settlement once per colony per
  completed week with `postOnceKeyedLedgerEntry` and a key such as
  `honey-carryover:<year>:<week>:<colonyId>`, leaving `storage` read-only (or
  keyed identically); persist the oversupply terms on the harvested lot with
  `withHoneyOversupplyOnLot` when the lot is minted, and update the doc.

#### N6. Extraction capacity is not worker-scaled; `HONEY_EXTRACTION_KG_PER_WORKER_DAY` only prices labour

- Evidence: `apiary-quality.ts#extractionLabour` (223-246) uses
  `HONEY_EXTRACTION_KG_PER_WORKER_DAY` (200) as a cost divisor, while
  `harvestCapacity` (965-997) gates on `DEFAULT_EXTRACTION_CAPACITY_KG` (200) or
  the booked seam capacity; `harvestApiaryHoney` passes no worker count
  (146-193). `apiaryExtractionLabour` hardcodes `crewSize = 1`
  (`apiary-quality.ts`, 272). `lat.md/enterprise-economics.md` says the constant
  "sets throughput".
- Impact: the published 200 kg/worker-day number never gates anything; one
  worker and fifty workers extract the same 200 kg default. The doc and the code
  disagree about what the constant means.
- Fix: in `harvestApiaryHoney`, derive `bookedExtractionKg` from available
  workers x `HONEY_EXTRACTION_KG_PER_WORKER_DAY` when no seam capacity is
  booked, and pass the crew size into `apiaryExtractionLabour`.

#### N7. There is no single honey-grade authority; four surfaces disagree, including two different storage-temperature defaults

- Evidence: `foundation.ts#apiaryQuality` (807-817) prefers the persisted
  `entry.honeyGrade` (written by the Night storage settlement, which ignores
  residue and health), while `registry-livestock-bees-actions.ts#manageBeesGrade`
  (1390-1433) ignores `entry.honeyGrade` and storage entirely;
  `observe-alerts.ts#apiaryStorageAlerts` (2735-2782) recomputes storage with
  `storageTempC ?? 20` and `observe.ts` qualityDetail uses the same 20 (614-621),
  but `manageBeesStorage` and `bees-winter-storage.ts` use `?? 15`. The sale
  path uses yet another aggregate (worst of all colonies and the lot,
  `registry-livestock-sales.ts:649-676`). `observe-views.ts` credentials read
  only `state.apiary[0]` with the hive-state grader (1712-1744).
- Impact: the same colony can show grade A in `get_apiary_quality`, B in
  `manage_bees action=grade`, C in the storage alert and settle at processing.
  An agent cannot tell which number is binding.
- Fix: one exported authority (e.g. `apiaryGradeAuthority(state)` returning
  `{hiveGrade, storageGrade, settledGrade}` per colony), used by
  `get_apiary_quality`, `manage_bees grade`, `apiaryStorageAlerts`, the
  credentials slice and `honeyStateGrade`; delete the 20 C default in favour of
  the settlement's 15 C.

#### N8. Sale grade aggregates every colony, including empty and rented-out ones

- Evidence: `registry-livestock-sales.ts#honeyStateGrade` (233-250) maps
  `state.apiary` with no `honeyKg > 0` or rented filter, takes `worstGrade`, and
  `sellLivestockProduct` folds it into the sale price (649-676).
- Impact: one empty colony carrying a stale storage grade (see N3/N4) or a
  rented colony's grade caps the price of every honey sale, even lots harvested
  from clean colonies.
- Fix: filter to colonies that actually contributed honey (`honeyKg > 0`,
  non-rented), or better, stamp source colony ids on the lot and aggregate only
  those.

#### N9. Harvest is all-or-nothing across colonies and always produces one worst-grade lot

- Evidence: `registry-apiary-harvest.ts#harvestApiaryHoney` ignores `colonyId`
  (the only input use is the ignored-argument list, 241-251), takes honey from
  every live non-rented colony (98-100, 138-142), grades the lot as the worst of
  all entries (269-288) and reduces each colony by the same fraction (297-357).
- Impact: one crystallized or smoke-tainted colony poisons the whole lot, and
  the agent cannot harvest a clean colony alone or leave a poor one to be
  cleaned first.
- Fix: accept an optional `colonyId`/`lotId` scope and grade/reduce only the
  selected colonies; keep the once-per-day and capacity gates.

#### N10. The apiary weather read omits persisted hazard uplift (heat dome), so warm-storage downgrade is muted on the hottest days

- Evidence: `src/farmbench/engine/bees.ts#createApiarySystem` calls
  `weatherForRunDay` with only seed/climate/yearIndex/day (1068-1073). The
  heat-dome uplift is applied only when `events` and `tick` are supplied
  (`weather.ts#resolveWeatherForDay`, 2098-2121), and the agronomy settlement
  does supply them (`agronomy.ts`, 1267-1274).
- Impact: on a heat-dome day the fields see the raised temperature but the
  honey store does not, so the warm-storage loss is understated exactly when it
  should peak.
- Fix: pass `events: state.events, tick: completedClock.ticks` in the apiary
  tick's `weatherForRunDay` call.

#### N11. The apiary constants in the husbandry catalog are never read and already disagree with the engine

- Evidence: `src/farmbench/catalog/data/realism/husbandry.json` declares
  `apiary_honey_grade_a_moisture_pct` 18.6, `apiary_honey_grade_b_moisture_pct` 20,
  `apiary_honey_extraction_kg_per_worker_day` 200,
  `apiary_dry_storage_max_temp_c` 30 and
  `apiary_dry_storage_max_humidity_pct` 65 (126-149), plus
  `apiary_forage_max_bloom_temp_c` 38 (156-159). Repository grep finds no reader
  of these ids; `dryStorageSuitability` hardcodes 30/65 (311-318) and
  `FORAGE_MAX_BLOOM_TEMP_C` is 35 (`apiary-quality.ts`, 31), with a comment
  still saying "(38 C)" (34-35).
- Impact: the published realism numbers are dead data and two of them already
  contradict the engine, so an operator tuning the catalog changes nothing.
- Fix: load these rows through the run catalog in `dryStorageSuitability`,
  `extractionLabour` and `forageIndex` (threading values as arguments like the
  other calibrated helpers), or delete the rows; align the bloom maximum in the
  same change.

#### N12. The `manage_bees` description omits `storage`/`dry_storage` (and most other routed actions)

- Evidence: `src/farmbench/tools/livestock/apiary.ts` (46-53) advertises
  inspect, establish, place, split, feed, treat, requeen, harvest,
  clean_storage, grade and contracts, while `manageBeesCore` also routes
  `storage`/`dry_storage`, `extraction`, `forage`, `standing`, `water`,
  `reposition`, `plan_move`, `stand_upkeep`, `sell_hive` and `dispose_colony`
  (`registry-livestock-bees.ts`, 208-275). There is no input schema enumerating
  actions either.
- Impact: an agent that learns only from tool descriptions will never discover
  the storage readout that this audit is about.
- Fix: enumerate every action and alias in the description (or split the tool),
  and add an `action` enum to the schema; keep `lat.md/tool-domains.md` in step.

#### N13. One paid clean-store action removes twice its advertised smoke taint

- Evidence: `registry-livestock-bees-actions.ts#manageBeesCleanStorage`
  subtracts `SMOKE_TAINT_MITIGATION_PCT` (25) and stamps
  `smokeTaintMitigationPct: 25` (1501-1510); the next tick in
  `bees-winter-storage.ts#settleApiaryWinterAndStorage` subtracts the stamp again
  (90-93), and `bees.ts` then clears the marker (1538-1540).
- Impact: a 60% tainted hive drops to 10% for one 1,200c action, and the quoted
  "mitigationPct: 25" is misleading.
- Fix: either subtract in the tool and do not stamp, or stamp only and let the
  tick subtract once.

#### N14. A residue violation can be cleared by harvesting the contaminated honey instead of disposing it

- Evidence: `food-safety.ts#clearApiaryResidueViolation` (1048-1080) treats
  `entry.colony.honeyKg <= 0` as "disposed"; `harvestApiaryHoney` moves the honey
  into a processing-grade lot and empties the hive (297-357). `clear_honey_residue`
  then clears the colony flag (`food-safety-residue-lab.ts`, 459-491).
- Impact: the contaminated honey survives as a sellable lot, so the hold can be
  lifted without destroying or re-testing the honey.
- Fix: require a persisted passing `residueTestResult` on the lot or a posted
  zero-value disposal of the honey lot (not merely an empty hive) in
  `clearApiaryResidueViolation`.

#### N15. Extracted honey lots have no storage aging; post-harvest storage is inert

- Evidence: `manageBeesStorage` returns `revaluedLots: 0` and never touches
  inventory (`registry-livestock-bees-storage.ts`, 92-110);
  `bees-winter-storage.ts#settleApiaryWinterAndStorage` ages only colony entries;
  the honey lot minted at harvest carries a fixed `grade`/`valueCents`
  (`registry-apiary-harvest.ts`, 377-390). No honey input exists on any
  `PROCESSING_LINES` profile (`value-added-processing.ts`, 60-200), and honey is
  not accepted by `store_grain` or the root-cellar path.
- Impact: once extracted, warm/humid storage cannot downgrade the lot and cool
  storage cannot crystallize it. The `dry_storage` tool is therefore a report
  about the hive, not about the warehouse, and the "storage" half of the persona
  loop stops at harvest.
- Fix: age honey lots at Night from persisted lot/structure storage fields
  (reusing `apiaryStorageQuality` and a honey-storage structure from L2), writing
  the grade/loss back through one authority; or, if on-hive storage is the
  intended whole model, say so and remove the post-harvest storage report.

### Low

#### N16. `clear_honey_residue` advertises `verified` but ignores it, and the lot re-sample is not colony-scoped

- Evidence: `food-safety-residue-lab.ts#clearHoneyResidue` passes
  `input['verified'] === true` (465-469) into
  `food-safety.ts#clearApiaryResidueViolation(state, colonyId, _verified)`, whose
  `_verified` parameter is unused (1048-1080); its `lotResample` accepts any
  honey lot with a passed residue result (1064-1070).
- Fix: either honour `verified` or remove it from the schema, and restrict the
  lot evidence to lots stamped with the colony's origin (see N2).

#### N17. Storage fields are not validated by `assertApiaryDepth`

- Evidence: `invariants-livestock.ts#assertApiaryDepth` (662-759) checks
  `honeyGrade`, moisture, purity, buyer standing, geography, forage ticks and
  harvest dates, but not `storageTempC`, `storageHumidityPct`, `storageDays`,
  `storedGrade` or `storageLossPct` (declared at `bees.ts`, 304-309).
- Impact: a corrupt or migrated save can carry a negative/NaN storage value into
  `dryStorageSuitability`, which throws `RangeError` and can crash the Night pass
  or an observation build.
- Fix: add the same finite/non-negative/range checks (humidity 0-100, days
  0-365, grade enum, loss 0-60) to `assertApiaryDepth`.

#### N18. `dryStorageSuitability` projects with a hard-coded 92% purity, so one response can report `gradeAfterDays: A` and `storedGrade: C`

- Evidence: `apiary-quality.ts#dryStorageSuitability` calls `honeyGrade` with
  `floralPurityPct: 92` (324-328), while `#apiaryStorageQuality` grades the same
  conditions with the real purity (410-419). `manageBeesStorage` returns both
  (`registry-livestock-bees-storage.ts`, 41-54, 99-103).
- Fix: pass purity (and smoke) into the suitability projection, or drop
  `gradeAfterDays` from its return so there is one projected grade.

#### N19. Extraction labour overcharges exactly one full worker-day

- Evidence: `apiary-quality.ts#extractionLabour` computes
  `ceil((200 / 200) * 8 + 0.5) = 9` worker-hours for exactly 200 kg (238-240).
- Fix: `Math.max(1, Math.ceil((honeyKg / HONEY_EXTRACTION_KG_PER_WORKER_DAY) * 8))`.

#### N20. Storage alerts are noisy and their enabling tool does not show the storage grade

- Evidence: `observe-alerts.ts#apiaryStorageAlerts` pushes a taint alert for
  every colony every build, including grade A (2748-2761), pushes a hold alert
  even when `remaining === 0` because `honeyWithdrawalUntilTick` is never cleared
  (2762-2779), and names `get_food_safety_status` as the enabling tool - but that
  tool only reports `withdrawalActive` and colony count
  (`w3-read-tools.ts#foodSafetyStatusTool`, 477-480).
- Fix: emit the taint alert only for grade != A, mark or skip expired holds, and
  point the enabling tool at `get_apiary_quality` (or add the grade to the
  food-safety read).

#### N21. The honey product catalog says no grade degradation is modeled

- Evidence: `src/farmbench/catalog/data/products/livestock.json`, honey entry
  notes: "Storable at ambient temperature when kept dry; no grade degradation is
  modeled." (20-35) - contradicted by `dryStorageSuitability` and the Night
  settlement.
- Fix: update the note to name the storage degradation model and its readout.

#### N22. The storage action reports one colony's climate, charges the whole apiary, and does not echo what it read

- Evidence: `registry-livestock-bees-storage.ts#manageBeesStorage` takes
  moisture/purity/temp/humidity/days from the first entry with `honeyKg > 0`
  (34-40) but prices carryover from every colony (`honeyStorageEconomics`,
  `registry-apiary-upkeep.ts`, 298-323); it has no `colonyId` input and the
  response omits `tempC`, `humidityPct` and `days`.
- Fix: accept an optional `colonyId`, report per-colony climate/days and the
  aggregate cost separately, and echo the climate used.

#### N23. The storage climate average is mass-agnostic and driven by daily maximum temperature only

- Evidence: `apiary-quality.ts#advanceHoneyStorage` averages with a day count
  (373-386), not stored kg, and `honeyStorageTempC` uses `ambientTempC` - the
  apiary tick passes `wx.tMaxC` (`bees-winter-storage.ts`, 113). A colony with
  1 kg and one with 50 kg get the same climate, and cold nights never count.
- Fix: weight by stored honey mass and use the day's mean temperature
  (`(tMaxC + tMinC) / 2`), or document the current basis as provisional.

#### N24. `sell_direct`'s honey hold gate keys on species mapping, which is deliberately null for honey

- Evidence: `market-channels.ts#sellDirect` computes
  `livestockProduct = speciesForLivestockProduct(crop) !== null` (539) and only
  then checks `apiarySaleBlocked` (963-979);
  `speciesForLivestockProduct('honey_extracted')` is `null`
  (`registry-livestock-sales.ts`, 143-170, with honey in
  `NON_ANIMAL_LIVESTOCK_PRODUCTS`, 193-195). No shipped channel lists honey, so
  this is latent today.
- Fix: key the gate on `isMappedLivestockProduct(crop)` or add an explicit
  `crop === 'honey_extracted'` branch, so any future honey-accepting channel
  cannot bypass a withdrawal hold.
