# Findings and fixes — honey-bee colony (`bees`)

All findings are **source-verified** from current `/workspace/farmer-bench/src` and catalog JSON. No runtime probe was executed; no `bun test`, full check chain or live provider was run. Severity: Critical = core-loop blocker / state corruption / harness crash / money mint; High = advertised capability dead, materially misleading, economically exploitable or major compliance gap; Medium = partial mechanic, hidden state or material agent friction; Low = localised schema/document/helper drift.

| ID | Severity | Title |
|---|---|---|
| HB-01 | High | Harvest accepts caller moisture/purity/taint labels and writes them into persisted apiary + lot grade |
| HB-02 | High | Published `splitReady` is not the gate used by `manage_bees action=split` |
| HB-03 | High | Split daughter id uses `apiary.length + 1`, colliding with establish high-water ids after losses |
| HB-04 | Medium | Bee chores charge wages but bypass scheduler capacity / `CARE_TASK_SPECS` |
| HB-05 | Low | `forageWeatherFactor` is unwired; its formula is duplicated inline in `canonicalPollinationFactor` |
| HB-06 | High | Siting geography multipliers are caller-supplied, not persisted landscape truth |
| HB-07 | Medium | Pollination sensitivity table uses 0.7 where the published value is 0.5 |
| HB-08 | Medium | Treatment clock/efficacy drift: no day-42 due gate, delayed knockdown, calibrated midpoint efficacy |
| HB-09 | Medium | 45-day flower-strip regrowth only cuts nectar 30%; no immediate starvation/mortality |
| HB-10 | Low | §4-cited source symbols/files no longer exist at the named paths |
| HB-11 | Low | Catalog 5,000¢ pollination fee is dead; 25,000¢ hive asset is booked at 20,000¢ |
| HB-12 | Low | `manage_bees action=water` accepts negative/unbounded `quantityL` with no cost |
| HB-13 | High | Contract settlement docks 25% unconditionally when no pollinator notice exists, even without spraying |

---

## HB-01 (High) — Caller-controlled honey grade at harvest reaches settlement

**Evidence (source-verified).** `registry-apiary-harvest.ts#harvestApiaryHoney:191-236` computes grade inputs with `numberArg(input, 'moisturePct', entry.honeyMoisturePct ?? 17.5)`, `floralPurityPct`, `smokeTaintPct`, `tempC`, `humidityPct`, `days` plus caller `input['crystallized']`. It writes those caller values back into the apiary entries (`honeyGrade`, `honeyMoisturePct`, `honeyFloralPurityPct`, `storedGrade` at `:283-305`) and into the minted lot (`grade`, `valueCents` at `:247-257,343-352`). Sale then derives its multiplier from that same persisted state (`registry-livestock-sales.ts#honeyQualityMultiplier:173-191` and `productQualityMultiplier:403-430`). In contrast `sellLivestockProduct` ignores caller `moisturePct`/`floralPurityPct`/`honeyGrade` (`:267-281`) and `registry-livestock-bees-storage.ts:39-51` rejects caller `smokeTaintPct` with `ignoredArgs`. The generated closed `manage_bees` schema admits all of these keys via `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:422-563`) and `V3_HANDLER_ARG_KEYS` (`:404-414`).

**Impact.** An agent can self-report clean, low-moisture, smoke-free honey on a tainted colony and mint a grade-A lot at 1.0 instead of processing at 0.4, inflating inventory value, cash on sale and the NAV honey-grade bucket (`scoring.ts:379-385`). This defeats the smoke-taint and withdrawal design in stages 8/10.

**Exact fix.** In `registry-apiary-harvest.ts#harvestApiaryHoney`, replace every `numberArg(input, …)` grade/storage input with the persisted value (`entry.honeyMoisturePct`, `entry.honeyFloralPurityPct`, `entry.smokeTaintPct`, `entry.storageTempC`, `entry.storageHumidityPct`, `entry.storageDays`, `entry.colony.chemicalResidueViolation`) and drop caller `crystallized` (use persisted crystallization from `apiaryStorageQuality`). Collect any supplied grade keys into an `ignoredArgs` list mirrored from `registry-livestock-bees-storage.ts:125`. Keep `crewSize`/`hourlyWageCents` as the only caller-tunable cost inputs and cap them to catalog bands.

**Positive regression.** Seed fixed; build a colony with `smokeTaintPct = 60`, `honeyKg > 0`, no withdrawal; harvest in evening with no grade arguments. Lot grade must be `processing`, multiplier 0.4, and `sell_product` must pay catalog price × 0.4 × standing band.

**Negative regression.** Same colony; call harvest with `moisturePct: 17, floralPurityPct: 98, smokeTaintPct: 0, crystallized: false`. All four keys appear in `ignoredArgs`, persisted state and lot grade remain `processing`, and cash is identical to the positive case.

---

## HB-02 (High) — Published split readiness is not the split handler's gate

**Evidence (source-verified).** `bees.ts#deriveSplitReady:231-239` requires queenright, population ≥ `SPLIT_MIN_POPULATION = 10_000` (`:215`), no active withdrawal and syrup ≥ `SPLIT_MIN_SYRUP_KG = 5` (`:218`). It is published by `get_apiary_quality` (`tools/registry/foundation.ts:590-594`) and `apiaryAlerts` (`bees.ts:714-721`). `manageBeesSplit` (`registry-livestock-bees-actions.ts:808-1040`) never calls it; it gates on population ≥ `rules.starting_population = 20_000` (`:862-873`), queenright, no contract reservation, no treatment/withdrawal, a `colony-split` lot and cap — ignoring health and syrup entirely.

**Impact.** The agent is told "split this colony" for a 12,000-population, well-fed hive and gets `VALIDATION_ERROR`; conversely a 20,000-population colony with empty syrup stores is split even though the published readiness says no. Neither health nor season/horizon is checked by the handler, so "too early/too late" splits have no code-level gate.

**Exact fix.** Export a single `splitGate(entry, ticks, rules)` from `engine/bees.ts` that combines `deriveSplitReady` with the catalog minimum strength and a remaining-horizon/season check; call it at the top of `manageBeesSplit` and have `get_apiary_quality`/`apiaryAlerts` publish the same predicate plus `splitBlockers[]`. Replace the hard-coded `rules.starting_population` check with that shared gate and include `healthPct` and `syrupReserveKg` in the rejection data.

**Positive regression.** Queenright colony, population 12,000, syrup 6 kg, healthy, day 120: `get_apiary_quality` reports `splitReady: true` and `manage_bees action=split` succeeds, producing two live colonies.

**Negative regression.** Same colony with syrup 0 kg (or health < 50, or day 355): `get_apiary_quality` reports `splitReady: false` with the blocking reason, `manage_bees action=split` returns `VALIDATION_ERROR` with the same blockers, and no inventory/ledger/state mutation occurs.

---

## HB-03 (High) — Split daughter id collides with establish high-water ids

**Evidence (source-verified).** `tools/livestock/registry-livestock-bees.ts#nextColonyId:35-49` allocates `max(parsed B-id sequence, extendedSystems.apiaryColonyHighWater) + 1` and writes the new high-water into state (`:186-189`). `tools/livestock/registry-livestock-bees-actions.ts#manageBeesSplit:931` instead uses `B-${String(state.apiary.length + 1).padStart(3,'0')}`, checks only currently-present ids (`:932-941`), and never updates the high-water mark. Winter loss removes colonies from `state.apiary` (`engine/bees.ts:1273-1277`), so `length + 1` is non-monotonic. `assertStateInvariants` rejects duplicate colony ids at `invariants.ts:815`.

**Impact.** After any winter loss of the highest-numbered colony, a valid split of another colony returns `VALIDATION_ERROR` ('next colony identifier is already in use'); after a successful split, a later `establish` can allocate the same id and fail the next tick's invariant. This breaks the stage-13 repeatability requirement.

**Exact fix.** Extract/export `nextColonyId` (or a shared `allocateColonyId(state)` that also updates `extendedSystems.apiaryColonyHighWater`) from `registry-livestock-bees.ts` and call it in both `establish` and `manageBeesSplit`; remove the `length + 1` expression. Return the high-water in the split result and ensure `assertApiary` validates `apiaryColonyHighWater >= max(B-id)`.

**Positive regression.** Establish B-001..B-003, simulate winter removal of B-003, then split B-001: daughter is B-004 (not B-003), a subsequent establish yields B-005, and `runTick` invariants pass.

**Negative regression.** Replay the same sequence with a forged `colonyId: 'B-003'` argument or a second split at the cap: the shared allocator still returns a fresh id or `CAPACITY_EXCEEDED`, no duplicate is written, and an attempted duplicate id fails `assertStateInvariants` before persistence.

---

## HB-04 (Medium) — Bee chores bypass scheduler capacity binding

**Evidence (source-verified).** Every `manage_bees` chore mutates state and posts a ledger entry directly — feed (`registry-livestock-bees-actions.ts:345-357`), treat (`:603-638`), requeen (`:778-794`), split (`:1010-1026`), reposition (`:1092-1104`), extraction (`:1247-1256`), clean storage (`:1327-1345`) — with no `createWorkOrder` or `capacityResourcesForState` call anywhere in the bee action files. `lat.md/scheduler.md:11` explicitly documents that feeding/watering/herd-work tools bypass capacity accounting, and `engine/care.ts#CARE_TASK_SPECS:48` has no hive/bee task; `engine/predation.ts#predationRisk:264` has no apiary reference.

**Impact.** Wages are charged but do not consume crew slots, so a one-person farm can perform unbounded same-phase chores and the advertised labour/capacity constraint for bees is cosmetic.

**Exact fix.** For each chore with labour cost, create a work order via `engine/scheduler/work-orders.ts#createWorkOrder` with `operation` mapped to the chore and bind `capacityResourcesForState` slots before mutating; queue with `needs_activation` when no slot is free (mirroring crop-work tools). Alternatively, if direct-charge chores are an intentional product decision, publish this explicitly in `get_action_capacity` and `get_apiary_quality` and add a bounded per-phase chore counter to `ApiaryState` so capacity is still represented.

**Positive regression.** With one hired hand already at full phase capacity, `manage_bees action=feed` returns `QUEUED` with an order id and `activate_work_order` enabling tool; no wage is charged until activation.

**Negative regression.** Dry-run or queued chore leaves `apiary` and `ledger` unchanged; a second identical call is idempotent by `dispatcher.ts:774-793`; an unstaffed farm cannot complete unlimited chores in one phase.

---

## HB-05 (Low) — `forageWeatherFactor` is dead; formula duplicated inline

**Evidence (source-verified).** `engine/bees.ts#forageWeatherFactor:532-556` has no callers in `src/` (grep confirms definition only). The live foraging computation is `apiary-quality.ts#forageIndex:358-408` in the apiary tick (`bees.ts:962-970`) and contract settlement (`:1359-1367`); the crop-yield path duplicates the temperature/rain/wind formula inline at `engine/agronomy-field-weather.ts#canonicalPollinationFactor:21-29`.

**Impact.** The helper named in the prompt as the foraging gate has no effect; three copies of near-identical weather math can drift independently.

**Exact fix.** Replace the inline expression in `canonicalPollinationFactor` with `forageWeatherFactor({ precipMm, tMinC, tMaxC, windMs })` from `engine/bees.ts`, and either make `forageIndex` consume the same helper for its non-smoke/non-drought part or delete `forageWeatherFactor` and update the §4 reference to `apiary-quality.ts#forageIndex`.

**Positive regression.** Fixed weather inputs produce bit-identical `canonicalPollinationFactor` output before and after the refactor, and `pollinationFactor` still lands in the 0.85–1.15 invariant band.

**Negative regression.** Changing the temperature/rain coefficient in `forageWeatherFactor` changes both crop pollination and bee forage in the same direction; no call site keeps an independent copy.

---

## HB-06 (High) — Siting geography multipliers are caller-supplied

**Evidence (source-verified).** `registry-livestock-bees-actions.ts#manageBeesPlace:137-152` computes `geographyForageFactor` from `numberArg(input,'distanceToBloomKm',0)`, `waterDistanceKm`, `shadePct` and `input['windbreak'] === true`, then persists the product into `placementFactor` (`:153-163`). `manageBeesReposition` sets the near-bloom factor from the site string (`:1067-1074`). `effectiveHives` (`engine/bees.ts:591-605`) and the tick's nectarFlow (`:975-985`) consume that persisted factor. The only persisted landscape truth consulted is an optional `apiarySeams[].fieldId`, which forces bloom distance to 0 (`:135-140`); `geographyForageFactor` (`apiary-quality.ts:512-538`) itself has no state access.

**Impact.** An agent can claim zero bloom distance, on-site water, full shade and a windbreak to raise the multiplier without any landscape state, inflating honey output, `effectiveHives`, pollination contract capacity and NAV. The best-vs-worst siting comparison is partly a caller label, not a simulated siting decision.

**Exact fix.** In `manageBeesPlace`/`manageBeesReposition`, derive `distanceToBloomKm`, `waterDistanceKm`, `shadePct` and `windbreak` from the linked field/landscape seam (`state.apiarySeams`, field coordinates, nearby water structures) using a single engine helper; if no truth exists, use a documented catalog default and echo caller values in `ignoredArgs`. Store the derived basis on the apiary entry and validate it in `assertApiary`.

**Positive regression.** Place a colony on a seam linked to a flowering field 0.2 km away with an on-farm water point: `placementFactor` reflects the derived geography and `effectiveHives` increases by exactly that factor.

**Negative regression.** Call `manage_bees action=place` with `distanceToBloomKm:0, waterDistanceKm:0, shadePct:100, windbreak:true` on a field 5 km from bloom: those keys appear in `ignoredArgs`, the derived multiplier is the landscape-based value, and honey/pollination revenue is unchanged from an honest call.

---

## HB-07 (Medium) — Pollination sensitivity table diverges from published values

**Evidence (source-verified).** `engine/bees.ts#CROP_POLLINATION:457-473` sets `canola/sunflower/potato/alfalfa` to `[0.5 hives/acre, 0.7 sensitivity]`; the prompt and design descriptions publish sensitivity 0.5 for those crops. `pollinationSensitivity` (`:481-483`) feeds `pollinationFactor` (`:513-522`) → `canonicalPollinationFactor` → crop quality/yield, and gates contract delivery (`bees.ts:1327`, `registry-apiary-contracts.ts:61`).

**Impact.** The measurable effect of a colony on pumpkin/canola/etc. yield is 40% stronger than published for four of the five named sensitive crops, and contract eligibility follows the same table.

**Exact fix.** Set the sensitivity half of those four tuples to 0.5 in `engine/bees.ts:CROP_POLLINATION`, preserving hive densities; add the sensitivity table to the catalog/source register so documentation and engine share one authority, and add a unit test asserting the published vector.

**Positive regression.** Fixed seed, identical effective hives on canola: `pollinationFactor` maximum band becomes 1 ± 0.075 instead of 1 ± 0.105, and realized yield moves by the published 0.5 sensitivity.

**Negative regression.** A crop with sensitivity 0 (e.g. corn) still returns factor 1 and cannot satisfy a pollination contract; changing the table cannot alter that.

---

## HB-08 (Medium) — Treatment clock and efficacy drift from catalog values

**Evidence (source-verified).** `catalog/data/apiary/apiary.json` publishes `mite_treatment_days: 42`, `mite_post_treatment_withdrawal_days: 14`, `mite_immediate_efficacy: 0.83`, `mite_cumulative_efficacy: 0.92`. `manageBeesTreat` (`registry-livestock-bees-actions.ts:493-502`) uses `calibratedVarroaEfficacy()` = midpoint 0.875 (`calibrated-livestock.ts:342-348`) instead of the catalog values, and sets withdrawal from the sum of the two catalog day fields (`:517-527` = 56 days). In the tick, immediate knockdown is only applied after `elapsedTicks >= 8` (`engine/bees.ts:1070-1079`), cumulative efficacy after `elapsedTicks >= 168` (`:1080-1085`); no alert or gate keys on "day 42 due" — `apiaryAlerts` uses mite level and `varroaSeasonFactor` (`bees.ts:656-665`).

**Impact.** The advertised 0.83/0.92 efficacy band and day-42 due timing are not the live behaviour; treatment appears less effective immediately and the calibrated midpoint silently overrides catalog data.

**Exact fix.** Apply the immediate knockdown synchronously in `manageBeesTreat` using catalog `mite_immediate_efficacy`, keep cumulative efficacy at catalog `mite_cumulative_efficacy` after `mite_treatment_days`, and add a `treatmentDueDay` field/alert derived from `varroaSeasonFactor` and catalog threshold so day 42 is observable. If the calibrated midpoint is the intended authority, remove the catalog efficacy fields or mark them explicitly superseded in the source register.

**Positive regression.** At day 42 with supers removed and a dose available, `manage_bees action=treat` immediately reports mite level ≈ starting × (1 − 0.83), withdrawal 56 days, and `get_bee_treatment_guard` reports the same remaining days.

**Negative regression.** Calling treat inside withdrawal returns `VALIDATION_ERROR` with no inventory or ledger change; caller-supplied `efficacy` or `withdrawalDays` keys are ignored/echoed in `ignoredArgs`.

---

## HB-09 (Medium) — 45-day regrowth cut is a nectar haircut, not starvation

**Evidence (source-verified).** `apiary-quality.ts#FORAGE_CUT_NECTAR_WINDOW_DAYS = 45:691-692` and `bloomBonusForField:700-720` return `nectarMultiplier: 0.7`, `blooming: false` for a cut inside the window. The apiary tick applies that multiplier to nectar flow (`engine/bees.ts:940-959`). Mortality/health from feed shortage only occurs at the day-365/day-60 night checkpoints (`bees-winter-storage.ts:55-69`) or after the ETA hits zero in winter with a 28-tick grace (`:76-87`).

**Impact.** Mowing a flower strip in mid-summer reduces nectar 30% but does not starve or kill colonies until seasonal settlement; the prompt's defining bad-practice failure is only partially wired.

**Exact fix.** In `bloomBonusForField`, return a dearth multiplier (e.g. `FORAGE_DEARTH_FLOOR = 0.3`) for a fresh cut inside the 45-day window, and in `createApiarySystem` apply a proportional daily health/population debit when a placed colony's indexed forage falls below the ration requirement for more than a bounded grace period, with an `apiary:starvation` alert naming `manage_bees action=feed`.

**Positive regression.** Fixed seed, a colony on a cut field inside day X..X+45: honey gain drops to the dearth rate, health declines after the grace window, and `get_apiary_quality` shows rising `winterRisk` before winter.

**Negative regression.** A cut outside the 45-day window (e.g. day X+46) restores the normal bloom/dearth multiplier and no starvation debit; `manage_bees action=feed` with syrup restores ETA and stops the health decline.

---

## HB-10 (Low) — §4 source symbols no longer exist at cited paths

**Evidence (source-verified).** The prompt cites `engine/apiary.ts#updateColony/deriveSplitReady/deriveWinterRisk/consumeColonyWater/hiveMoveStress/pollinationFactor/effectiveHives/forageWeatherFactor/apiaryBloomActive` (all actually in `engine/bees.ts`), `engine/apiary-processing.ts#honeyGrade/smokeTaintIndex` (actually `engine/apiary-quality.ts#honeyGrade` and `#SMOKE_TAINT_ONSET_INDEX`/`#smokeHoneyTaintRisk`), `catalog/schemas.ts#ANIMAL_IDS` (no such constant; `AnimalCatalogSchema` uses open string ids), and `tools/livestock/registry-livestock-buy.ts#buyLivestockToolEntries` (buy handler is `tools/livestock/registry-livestock-sales.ts#buyLivestock`, entry in `tools/livestock/livestock.ts#livestockToolEntries`).

**Impact.** A source-first auditor following §4 literally will search dead paths and may misclassify a moved symbol as missing. No runtime defect; documentation drift only.

**Exact fix.** Update the audit prompt's §4 symbol map (and `lat.md` tool-plumbing pointers if the owning docs are revised by their owner) to current owners; keep a `@lat` code ref at the new owner symbols so source links resolve.

**Positive regression.** Every §4 cited symbol resolves via `lat locate` to a live exported symbol with a `@lat` or wiki-link back-reference.

**Negative regression.** A renamed/moved symbol in a later refactor is caught by `lat check` broken-link validation rather than silently leaving a stale path in the audit prompt.

---

## HB-11 (Low) — Catalog pollination fee is dead; hive asset booked at 80%

**Evidence (source-verified).** `catalog/data/apiary/apiary.json` has `pollination_fee_cents_per_colony: 5000`, but the only non-catalog reference is a test (`tests/unit/engine/bees-w7-environmental.test.ts:111`); live offers use `calibratedPollinationFeeCentsPerHive()` = 7,750 (`registry-apiary-contracts.ts:145-152`). `manageBees` establishes `valueCents = round(hive_value_cents × starting_health_pct/100) = 20,000` (`registry-livestock-bees.ts:157-160`) while debiting the full 25,000¢, and the daily tick repeats the health/population-discounted formula (`engine/bees.ts:1198-1204`).

**Impact.** The catalog's 5,000¢ fee and the literal "25,000¢ hive value asset" are not what settlement/NAV shows; a reader comparing catalog to ledger sees a 5,000¢ discrepancy and a 20,000¢ opening asset.

**Exact fix.** Mark `pollination_fee_cents_per_colony` as legacy/superseded in the apiary catalog README and source register (or make `calibratedPollinationFeeCentsPerHive()` read it as the band anchor), and document in `lat.md/enterprise-economics.md` that `valueCents` is the health/population-discounted residual basis while 25,000¢ is the acquisition debit and full-condition basis.

**Positive regression.** `get_apiary_quality` and NAV report `valueCents = 20,000` at open with health 80% and population 20,000, and contract offers report the 7,750¢ calibrated baseline with their provenance.

**Negative regression.** A caller passes `feeCentsPerHive: 50000` to `accept_contract`: the offer's engine-derived fee is used, the argument is ignored/echoed, and settlement invariant recomputation still passes.

---

## HB-12 (Low) — `manage_bees action=water` accepts negative/unbounded quantity

**Evidence (source-verified).** `registry-livestock-bees-actions.ts#manageBeesWater:374-405` computes `newWater = Math.min(300, (colony.colony.waterL ?? 0) + quantityL)` from `numberArg(input,'quantityL',0)` with no sign or bound validation and no ledger/inventory posting. `consumeColonyWater` (`engine/bees.ts:104-115`) then treats a low reserve as dehydration stress, so a negative `quantityL` can deliberately induce 0.5 health/tick loss and 0.5× nectar.

**Impact.** A caller can self-inflict or self-adjust hydration without a water source, cost or capacity check; the good-vs-bad water chore has no economic basis.

**Exact fix.** Require `quantityL` to be a finite positive safe number within a catalog cap (e.g. `COLONY_WATER_DEFAULT_L × 75`), reject with `VALIDATION_ERROR` otherwise, and either charge a catalog water/ labour cost through `postLedgerEntry` or explicitly label water as a free stock chore in the description and `data`.

**Positive regression.** `quantityL: 4` on a depleted colony raises `waterL` to 4 and clears the `apiary:water` alert on the next observation.

**Negative regression.** `quantityL: -100` or `1e12` is rejected with state unchanged; repeated identical water calls remain idempotent at the dispatcher boundary.

---

## HB-13 (High) — Unconditional 25% contract fee dock without a pollinator notice

**Evidence (source-verified).** `engine/bees.ts#createApiarySystem:1351-1369` computes `coordinated` from `pollinatorNoticeActive(state, targetFieldId, clock)` and then calls `beekeeperFallout({ hivesAdjacent: true, bloomSpray: true, coordinated })` with `bloomSpray` hard-coded to `true` at contract settlement. `pollinatorNoticeActive` (`engine/sprayer-hygiene.ts:533-549`) returns false unless a dated `notify_pollinators` record exists. `feeFactor = (1 - fallout.feeDockShare) × forageScale`; `beekeeperFallout` (`apiary-quality.ts:859-876`) docks 25% only for bloom spray with hives adjacent and no coordination. The daily tick's drift path correctly derives `bloomSpray` from an actual active spray order (`bees.ts:921-929`).

**Impact.** Every delivered pollination contract is silently docked 25% unless the agent happens to file a pollinator notice, even on a farm that never sprayed. Honouring a contract at the calibrated 7,750¢ fee is therefore not achievable through ordinary play, and the penalty is unrelated to the advertised breach condition (spraying the colony's own bloom).

**Exact fix.** In `bees.ts:1351-1369`, compute the settlement `bloomSpray` from persisted spray history for the contracted field during the rental window (e.g. active/complete spray orders with `targetFieldId` and `pesticide` bloom flag), and pass that value to `beekeeperFallout` together with `coordinated`. Keep a separate, explicitly named `coordinationBonus` only if intended; expose `bloomSpray`/`sprayOrderId` in `deliveryBasis` and `beekeeperFeeDockShare`.

**Positive regression.** Fixed seed, accepted contract on a flowering field, no spray during the window: `settlementKind='delivery'`, `beekeeperFeeDockShare=0`, settlement = `feeCentsPerHive × fulfilledColonies × forageScale`.

**Negative regression.** Same contract with an uncoordinated bloom spray on the contracted field: `beekeeperFeeDockShare=0.25`, `deliveryBasis` names the spray order, beekeeper standing falls, and settlement is 25% lower; `assertApiaryContracts` still recomputes the same `settlementCents`.
