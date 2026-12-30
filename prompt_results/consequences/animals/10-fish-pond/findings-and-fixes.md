# Findings and fixes

Re-derived on 2026-12-29 from current source for `prompts/consequences/animals/10-fish-pond.md`. Evidence class is `source-verified` for every finding unless noted; no runtime probe was authorised or run. Severity is ranked high → low.

## Resolved since prior audit

The prior `prompt_results/consequences/animals/10-fish-pond/` pass (historical, 2026-12-28) reported 15 findings (F-01 … F-15 in that report). Each is re-checked against current source; none has an implementing symbol that closes it:

| Prior id | Prior finding (short) | Current status | Current evidence |
|---|---|---|---|
| F-01 (prior) | `fishSpillContainmentQuote` has zero callers | **Still open** | `rg "fishSpillContainmentQuote" src/` finds only its declaration at `src/farmbench/engine/species-husbandry.ts:1470` (now F-11). |
| F-02 (prior) | Stocked pond retired by `sell_structure` | **Still open** | `structures.ts#structureInUse` has no `aquaculture.ponds` branch; `sell_structure` filters ponds out unconditionally at `structures.ts:385-405` (now F-01, raised to High). |
| F-03 (prior) | `buildFishPond` debits `equipment`, no `costBasisCents` | **Still open** | `animal-enterprises.ts:1255` still debits `equipment`; structure entry (1258-1270) carries no `costBasisCents` (now F-03). |
| F-04 (prior) | Water shortage absent from `fishPondStatus` | **Still open** | `fishPondStatus` (452-511) still returns demand-only `waterLToday`, no `waterDeliveredLToday`/`waterShortagePct`; observation copies it (now F-07). |
| F-05 (prior) | No shared-water consumptive coupling | **Still open** | `advanceAquacultureNight` returns `{ledger, finance, notices, structures, extendedSystems}` and never writes `state.water` (now F-09). |
| F-06 (prior) | `aerate`/`treat` need a worker while care allows owner | **Still open** | `aerateFishPond:657` and `treatFishPond:719` call `workerAvailable` only; `careForFishPond:1565` alone has the owner fallback (now F-06). |
| F-07 (prior) | Fire/storm damage not mirrored to pond `conditionPct` | **Still open** | `events.ts:1046-1057` maps `structures` only; no `extendedSystems.aquaculture` write (now F-10). |
| F-08 (prior) | Fish harvest order completes in scheduler without harvest | **Still open** | `scheduler/index.ts:2688-2700` skips crop settlement for `isFishHarvest` but does not stop order progression; the order still reaches `complete` (now F-08). |
| F-09 (prior) | Observation oxygen/disease/health alerts suppressed once harvest-ready | **Still open** | `observe-alerts.ts:2291` and `:2311` still gate oxygen/disease on `!status.harvestReady`; health remains an `else if` after harvest-ready (now F-15). |
| F-10 (prior) | `manage_fish_pond` coerces unknown action/ration | **Still open** | `crop-animal-expansion.ts:773-780` and `:816-819` still default unknown strings to `care`/`plan` (now F-16). |
| F-11 (prior) | Notice text names non-existent `aerate_fish_pond` / `treat_fish_pond` | **Still open** | `animal-enterprises.ts:1132` and `:1138` still embed the phantom tool names (now F-17). |
| F-12 (prior) | `fishPondStatus.inSeason` disagrees with the carry-over gate | **Still open** | `fishPondStatus:505` still computes `60 ≤ day ≤ 330` only, while `pondActionInSeason:516-526` allows carry-over (now F-18). |
| F-13 (prior) | `residueLb` persisted with no consumer | **Still open** | Only written at harvest (`animal-enterprises.ts:1529`); no status/observation/nutrient read (now F-19). |
| F-14 (prior) | Unstocked ponds never weather | **Still open** | `advanceAquacultureNight:905-908` still early-returns when no pond is stocked (now F-20). |
| F-15 (prior) | `DEAD_FISH_NOT_SALEABLE` unreachable via engine-minted lots | **Still open** | No engine path mints a `grade:'dead'` lot; `UNSOUND_LOT_GRADES` lacks `dead` so only `sellFish` guards it (now F-21). |

No prior item is marked resolved: the source tree still contains the same un-callered helpers and missing seams.

## Findings

| Id | Severity | Finding (file / symbol) | Caller chain | Persisted before → after | Ledger / NAV effect | Proposed fix | Evidence |
|---|---|---|---|---|---|---|---|
| F-01 | **High** | **A stocked pond can be retired through `sell_structure` with no harvest, lot, disposal or fish-lot lien check.** `src/farmbench/tools/registry/structures.ts#structureInUse` checks perennial blocks, value-added/post-harvest lines, inventory storage, fuel delivery, water supply and housing, but never `state.extendedSystems.aquaculture.ponds`. `sell_structure` (lines 385-405) then filters the pond out of `aquaculture.ponds` unconditionally. | `sell_structure` → `structureInUse` (passes) → `lienSaleGuard(structureId)` → removes structure + pond → books proceeds | `ponds[]` with `fingerlings>0`, health/survival/growth → ponds[] without the pond; `structures[]` minus pond; inventory unchanged | Proceeds posted cash / `structures` / `other_income`; live fish book value (never in NAV) silently written to zero; no `POND_MORTALITY` disposal debit | Add a stocked-pond branch to `structureInUse`: `if (pond?.fingerlings !== undefined) return {inUse:true, reason:'pond holds fish; harvest first', enablingTool:'harvest_fish_pond'}`. Regression pair below. | `source-verified` (`structures.ts:60-180,385-405`; `animal-enterprises.ts#FishPondState`) |
| F-02 | **High** | **Nightly pond-structure wear destroys 100% of pond capital inside one grow-out.** `advanceAquacultureNight` (lines 1075-1100) applies `wear = clamp(2 + round((100-health)/25) + round(shortage/50), 0, 10)` condition points **per stocked Night**. A 1-acre pond at perfect care (health 100, no shortage) loses 2 points/night → condition 0 after **50 Nights**, while `FISH_GROWTH_DAYS` is 120. `pondRepairCentsPerPoint` (lines 157-167) returns `max(400, ceil(fullValue/100))` = 4,000c/point for a 400,000c pond, so restoring full condition costs the full 400,000c capital. Source-derived 1-acre `plan` cycle: revenue ≈ 226,050c, cash costs ≈ 211,130c (`fingerlings+feed` 150,000 + care 60,000 + disposal ≈1,130), operating margin ≈ +14,920c, gross NAV change after 400,000c wear ≈ **−385,080c**. This contradicts the `FISH_CENTS_PER_LB` comment ("clears a positive margin") and the FP-01 positive test expectation. | `advanceAquacultureNight` (Night system `systems.ts#createAquacultureSystem`) → `applyStructureConditionWrite` → `pondStructureConditionCents` in `scoring.ts` | `structures[].condition 100 → 0` over 50 nights, `fullResaleValueCents 400000`, `resaleValueCents 0`, pond `conditionPct 0` | `environmentalQualityBreakdown.structureConditionCents` reaches −400,000c; NAV loses the entire pond basis | Recalibrate wear to the published grow-out (e.g. ≤0.5 pt/night so a 120-day cycle costs ≤60% of basis), or price repair from a recovery fraction, or reduce `POND_CAPITAL_CENTS_PER_ACRE` / add a scheduled maintenance charge. Keep the repair no-NAV-mint invariant (`cost ≥ restored value`). | `source-verified` (arithmetic from `POND_CAPITAL_CENTS_PER_ACRE`, `FISH_*`, `pondRepairCentsPerPoint`, `advanceAquacultureNight:1085-1100`, `scoring.ts#pondStructureConditionCents`) |
| F-03 | **Medium** | **Pond capital is booked to `equipment`, not `structures`, and the structure carries no `costBasisCents`.** `buildFishPond` (line 1255) debits `equipment` for `acres × 400,000`; the `structures[]` entry (1258-1270) has no `costBasisCents`. `sell_structure` computes `bookValueCents = min(costBasisCents ?? 0, structures balance) = 0`, so the full net proceeds are booked as a gain on a capital asset that never retired from `equipment`. | `build_fish_pond` → `buildFishPond` posts `equipment`/cash; `sell_structure` → `structureRecordedCostBasisCents` falls back, `bookValueCents = 0` | Ledger `equipment` balance carries pond capital; structure entry has no `costBasisCents` | NAV structures[] is correct via `fullResaleValueCents`, but balance-sheet/P&L gain-vs-loss is misstated | Post pond capital to `structures` (matching every other structure build path) and stamp `costBasisCents: capitalCents`. | `source-verified` (`animal-enterprises.ts:1247-1275`; `structures.ts:290-340`) |
| F-04 | **Medium** | **`harvestFishPond` leaves `stockedYearIndex`/`stockedDay` stale, so an emptied pond can be re-stocked out of season.** The harvest destructuring (`animal-enterprises.ts:1458-1526`) clears `fingerlings`, `growthDays`, health, survival, ration, water, oxygen, disease, condition, care/aerate/treat stamps and `matured*`, but **not** `stockedYearIndex`/`stockedDay`. `pondActionInSeason` (516-526) then treats the unstocked pond as a prior-year carry-over (`stockedYearIndex < clock.yearIndex && day < 60`) and `stockFishPond` accepts a fresh cycle before day 60. `fishPondStatus.daysGrowing` also reports stale days for the empty pond. | `harvest_fish_pond` → `harvestFishPond`; later `stock_fish_pond` → `pondActionInSeason` | Unstocked pond retains `stockedYearIndex` from the harvested cycle; `stock_fish_pond` succeeds day 20 of the next year | No ledger effect; season gate bypassed | Clear `stockedYearIndex`/`stockedDay` on harvest (and set them only on stocking); or gate the carry-over branch on `fingerlings !== undefined`. | `source-verified` (`animal-enterprises.ts:1445-1535`, `516-526`) |
| F-05 | **Medium** | **Mortality stops at the 40% survival floor, mass-mortality is unreachable, and `worstNightDeaths` has no consumer.** `advanceAquacultureNight` computes `survivalPct = max(40, prev*(1-mortality))` and `survivingCount = round(fingerlings * (survivalPct / prev))`. Once `prev === 40`, the ratio is exactly 1 → **zero further deaths**, so compounding mortality plateaus. `POND_MASS_MORTALITY_SHARE = 0.5` can never be met because `FISH_DAILY_MORTALITY_RATE * (1 + stress)` peaks ≈ 0.019/night; the mass-mortality notice branch is dead. `worstNightDeaths` is persisted and then cleared at harvest, but no tool, alert, invariant or sale gate ever reads it. `openedWith = fingerlings + deaths` also double-counts the denominator. | Night system → `advanceAquacultureNight` | `survivalPct` clamps at 40, `fingerlings` freezes; `worstNightDeaths` persists without effect | Disposal debits stop at the floor | Clamp `survivingCount` against the floor independently (so the floor is a survival *share*, not a stall), or let mortality continue to reach 0; surface `worstNightDeaths`/`massMortality` in status or a sale/stress readout; compute `openedWith` as the pre-night count; retire or wire `POND_MASS_MORTALITY_SHARE`. | `source-verified` (`animal-enterprises.ts:1020-1073,1148-1155,1495`) |
| F-06 | **Medium** | **`aerateFishPond` / `treatFishPond` require a hired worker while `careForFishPond` allows the owner.** Both call `(state.labour?.workers ?? []).find(workerAvailable)` (lines 657, 719) and return `WORKER_UNAVAILABLE` when none is found. The canonical opening is owner-only (`state.labour === undefined`), so paid oxygen/disease recovery is unreachable until a worker is hired, while care and night operate owner-only. | `manage_fish_pond action=aerate`/`treat` → `aerateFishPond` / `treatFishPond` | Paid recovery refused; oxygen/disease persist; mortality continues | No cost posted on refusal | Extract one `pondCrewAvailable(state)` accepting `(extendedSystems?.wellbeing?.fatigue ?? 0) < 90` as `careForFishPond` does, and use it in both. | `source-verified` (`animal-enterprises.ts:648-668,710-730,1554-1570`) |
| F-07 | **Medium** | **Water shortage is not observable in the status tool or observation.** `fishPondStatus` (452-511) returns `waterLPerAcreToday` and `waterLToday = acres × 2,000` (demand) and omits the persisted `waterDeliveredLToday` / `waterShortagePct`. The `PondObservation` view (`observe-views.ts:8038-8072`) copies the same fields. Only the Night `POND_WATER_SHORTAGE` notice (>5%) discloses it, and that notice's enabling tool (`manage_fish_pond`) cannot change supply. | `get_fish_pond_status` → `fishPondStatus`; `buildObservation` → pond view | Pond `waterShortagePct: 40` still reports full demand as `waterLToday` | None | Add `waterDeliveredLToday` and `waterShortagePct` to `fishPondStatus` and the observation view; relabel `waterLToday` as demand. Point the notice/alert at the actual remedies (well repair / water-right curtailment read). | `source-verified` (`animal-enterprises.ts:497-499`; `observe-views.ts:8052-8060`; `observe-alerts.ts:5649`) |
| F-08 | **Medium** | **An activated fish harvest work order completes in the scheduler without a harvest.** `createFishHarvestWorkOrder` books `operation:'harvest'`, `effectData:{kind:'harvest_crop',cropId:'fish'}`. `activate_work_order` makes it active and `runScheduler` progresses it to `complete`; `scheduler/index.ts:2688-2700` deliberately skips crop settlement for `isFishHarvest`, so the order completes with no `harvestFishPond` call and no lot. A later `harvest_fish_pond` returns `WORK_ORDER_NOT_ACTIVE` and the agent must book a fresh order. | `create_fish_harvest_work_order` → `activate_work_order` → `runScheduler` completes | order `active → complete`; pond still stocked; inventory unchanged | None | Skip scheduler progression for `harvest_crop`/`cropId:'fish'` orders (leave active until `harvest_fish_pond`), or route completion through the harvest settlement. Regression: activated fish order stays active across a tick. | `source-verified` (`animal-enterprises.ts:863-897`; `scheduler/index.ts:2688-2700`) |
| F-09 | **Medium** | **No shared-water consumptive coupling.** `pondWaterSupplyL` reads `state.water.wells` / `rights` and returns an allocation factor, but `advanceAquacultureNight` never writes pond abstraction into `state.water` (rights `usedMl`, well depletion). Crop irrigation never sees pond draw, so "drought/well curtailment spreads from pond to other water users" is read-only. | `advanceAquacultureNight` → `pondWaterSupplyL` (reads only) | No water state mutation; pond draw does not consume the shared allocation | None | Post pond abstraction to the shared water state (drip quota used by irrigation) or document the projection-only limitation. | `source-verified` (`animal-enterprises.ts:533-580`) |
| F-10 | **Medium** | **Fire/storm damage on a pond structure is not mirrored into `pond.conditionPct`.** `events.ts:1046-1057` writes 25 condition points on `structures[]` via `applyStructureConditionWrite` but never touches `extendedSystems.aquaculture.ponds`. For a stocked pond the next Night re-mirrors; for an unstocked pond `advanceAquacultureNight` early-returns, so `get_fish_pond_status` keeps reporting a stale `conditionPct` while the structure and NAV are lower. | fire/storm event → `events.ts` structure write → no pond write | structure 100→75, pond `conditionPct` stays 100 | NAV `pondStructureConditionCents` correctly drops | Mirror structure condition into the matching pond in the event-damage path, or derive `conditionPct` from `structures[]` in `fishPondStatus`. | `source-verified` (`events.ts:1046-1057`; `animal-enterprises.ts:1080-1105`) |
| F-11 | **Medium** | **Pond spill containment is a zero-caller helper.** `species-husbandry.ts#fishSpillContainmentQuote` (1465-1478) returns `{costCents: 1200, contained: true}` from `diseasePressurePct > 0`, but no tool, engine action or event calls it (`rg` occurrences: 1, the declaration), while `lat.md/environmental-systems.md:35` states spills are quoted per event via this helper. | none — no public trigger | no spill state is ever written | none | Wire a paid pond spill-containment action (tool or event) that calls the quote, charges once and reduces pressure/spread; or correct the `lat.md` claim. | `source-verified` (`species-husbandry.ts:1460-1478`; `lat.md/environmental-systems.md:35`) |
| F-12 | **Medium** | **Status publishes a repair price 10× below the actual charge.** `get_fish_pond_status` publishes `repairCentsPerPoint: POND_REPAIR_CENTS_PER_POINT` (=400, the floor) in `economics`, but `repairFishPond` charges `pondRepairCentsPerPoint(structure) = max(400, ceil(fullValue/100))`, which is 4,000c/point for a 1-acre 400,000c pond (400,000c to restore a fully worn pond). | `get_fish_pond_status` → static constants; `manage_fish_pond action=repair` → `repairFishPond` | No state change; only the published quote is wrong | Actual repair charges `repairs` 4,000c/point | Publish the per-structure quote (`pondRepairCentsPerPoint`) or a range derived from the pond's basis in the status readout. | `source-verified` (`crop-animal-expansion.ts:750-752`; `animal-enterprises.ts:157-167,787-840`) |
| F-13 | **Medium** | **`manage_pasture action=assign` can assign pasture to a field holding a pond.** `validatePastureAssignment` (`engine/housing.ts:572-611`) checks crop/energy/failed assets but not `fishPondForField`; the `manage_pasture` and `assign_pasture` handlers write `pastureAcres` directly. `buildFishPond` refuses a pasture field (`fishPondFieldBuildBlock`), so the reservation is one-directional: a pond field can be double-used for grazing/forage while also demanding 2,000 L/acre/day. | `manage_pasture action=assign` / `assign_pasture` → `validatePastureAssignment` | `field.pastureAcres` set on a pond field; pond and pasture coexist | None directly; double-use of field and water | Add a `fishPondForField` check in `validatePastureAssignment` returning `FIELD_UNAVAILABLE` with `enablingTool: 'get_fish_pond_status'`. | `source-verified` (`housing.ts:572-611`; `field-work.ts:1687-1710`; `animal-enterprises.ts:392-440`) |
| F-14 | **Medium** | **`sell_product` on a fish lot redirects to a dead crop outlet.** `markets.ts#sell_product` treats `fish` as a harvest lot (`hasHarvestLot`) and calls `cropSaleRedirectFor`; with no fish channel row the redirect is `['sell_spot']` (`market-sale-redirect.ts:76-96`). `sell_spot` cannot settle a non-bushel product, so an agent following the hint hits another refusal instead of `sell_fish`. | `sell_product` (product=`fish`) → `cropSaleRedirectFor` → `VALIDATION_ERROR` redirect `['sell_spot']` | No state change (refusal) | None | Special-case `fish` in `sell_product` to redirect to `['sell_fish']` (or refuse with `NOT_FOUND` naming `sell_fish`), mirroring the crop redirect convention. | `source-verified` (`markets.ts:1425-1442`; `market-sale-redirect.ts:55-99`) |
| F-15 | **Low-Medium** | **Observation alerts are suppressed once a pond is harvest-ready.** `observe-alerts.ts` gates the oxygen alert (`:2291`) and disease alert (`:2311`) on `!status.harvestReady`, and the health alert (`:2277`) is the `else if` branch after `if (status.harvestReady)`. A mature pond can crash oxygen <60 or breach disease ≥50 with no observation alert; only the Night notices fire. | `buildObservation` → `domainObservationAlerts` → pond alerts | No observation alert (notices still persist) | None | Drop the `!status.harvestReady` gating on oxygen/disease and make health/care an independent `if`. | `source-verified` (`observe-alerts.ts:2263-2325`) |
| F-16 | **Low** | **`manage_fish_pond` silently coerces unknown `action`/`ration`.** `crop-animal-expansion.ts:773-780` maps any unrecognised `action` to `care`, and `:816-819` maps any unrecognised `ration` to `'plan'`. The caller is charged 500c and state changes under a wrong configuration instead of a `VALIDATION_ERROR`. | `manage_fish_pond` → coercion → `careForFishPond` | Pond cared and charged despite the wrong action | Care cost posted | Validate `action ∈ {care,aerate,treat,repair}` and `ration ∈ {plan,under,over}`; refuse with `VALIDATION_ERROR` and no ledger posting. | `source-verified` (`crop-animal-expansion.ts:771-830`) |
| F-17 | **Low** | **`POND_OXYGEN_ALERT` / `POND_DISEASE_ALERT` notice text names phantom tool ids.** Messages at `animal-enterprises.ts:1132`/`:1138` say `aerate (aerate_fish_pond)` / `treat (treat_fish_pond)`; no such tools exist (the tool is `manage_fish_pond` with `action=aerate`/`treat`). The structured `enablingTool` mapping (`observe-alerts.ts:5655-5656`) is correct, but free text misleads a text-only agent. | `advanceAquacultureNight` `addNotice` messages | notice text persisted | None | Change the strings to `manage_fish_pond action=aerate` / `action=treat`. | `source-verified` (`animal-enterprises.ts:1130-1140`) |
| F-18 | **Low** | **`fishPondStatus().inSeason` disagrees with the action gate for carry-over ponds.** `pondActionInSeason` allows a prior-year-stocked pond to be harvested before day 60; `inSeason` (`fishPondStatus:505`) is `60 ≤ day ≤ 330` only. A carry-over pond at day 20 reports `inSeason: false` while `harvest_fish_pond` accepts it. | `get_fish_pond_status` → `fishPondStatus` | status readout inconsistent with gate | None | Reuse `pondActionInSeason(clock, pond)` for the status readout. | `source-verified` (`animal-enterprises.ts:451-527`) |
| F-19 | **Low** | **`residueLb` is persisted but has no consumer.** `harvestFishPond` sets `pond.residueLb = round(surviving × 0.1)`; invariants validate it, but `fishPondStatus`, the observation pond view, nutrient credits and ledger code never read it. | `harvestFishPond` writes only | `residueLb` set; no observable or settled effect | None | Surface `residueLb` in status (and, if intended, feed nutrient credits/soil carryover); otherwise document it as bookkeeping only. | `source-verified` (`animal-enterprises.ts:1528-1532`; `invariants-extra.ts:282-284`) |
| F-20 | **Low** | **Unstocked ponds never weather or wear.** `advanceAquacultureNight` returns early when no pond has `fingerlings` (lines 905-908), so an empty built pond never loses condition; the same early return causes F-10's stale readout. | `systems.ts` → `advanceAquacultureNight` early return | Unstocked structure condition unchanged | None | Age structure condition independently of stock (e.g. gate on `installedDay`), or document the intent. | `source-verified` (`animal-enterprises.ts:899-910`) |
| F-21 | **Low** | **`DEAD_FISH_NOT_SALEABLE` is effectively unreachable via engine-minted lots, and the shared lot gate does not treat `dead` as unsound.** No engine path creates a `grade:'dead'` fish lot (deaths are subtracted from `fingerlings` in the Night tick; `sellFish` splices a lot at zero). `UNSOUND_LOT_GRADES` (`food-safety.ts:561-572`) omits `dead`, so a crafted dead lot would pass `lotConsumptionBlock`/donation while `sellFish` refuses it. | `sellFish` guard only | crafted lot pending `grade:'dead'` | None | Keep the guard; add `dead` to `UNSOUND_LOT_GRADES` so every outlet agrees, or persist a dead-stock lot routed through paid disposal. | `source-verified` (`animal-enterprises.ts:1693-1705`; `food-safety.ts:561-572`) |
| F-22 | **Low** | **`manage_fish_pond` drops the engine's `enablingTool` on failure; `harvest_fish_pond` `NO_CREW` is inconsistent.** `aerateFishPond`/`treatFishPond` return `enablingTool:'hire_worker'` on `WORKER_UNAVAILABLE`, but the handler's failure branch returns `data: {}` (crop-animal-expansion.ts:786-798, :800-812). Separately, `harvest_fish_pond` refuses with `NO_CREW` only when `state.labour !== undefined && state.labour.workers.length === 0`, which contradicts the owner-operated care path and never triggers when `labour` is undefined. | `manage_fish_pond` / `harvest_fish_pond` handlers | refusal data only | None | Propagate `enablingTool` from every engine refusal; align the crew gate with the owner-availability rule (or a single shared helper). | `source-verified` (`crop-animal-expansion.ts:640-665,779-814`) |
| F-23 | **Low** | **`POND_MORTALITY` fires on any death, every night, and can crowd out other actionable notices.** `advanceAquacultureNight:1144` emits `POND_MORTALITY` whenever `deaths > 0` — nearly every night at a 0.5% baseline (≈2.5 deaths/night for 500 fish). `observe-views.ts:7770-7787` prioritises every `POND_*` notice ahead of generic actionable notices in the 100-notice slice, so a 120-night grow-out can fill the entire actionable slice with pond notices. | Night system → notices; `buildObservation` notice slice | ~120 `POND_MORTALITY` notices per grow-out | None | Threshold/throttle the per-night notice (e.g. only when deaths exceed a share or once per window), and cap pond-priority share so it cannot evict all other actionables. | `source-verified` (`animal-enterprises.ts:1142-1146`; `observe-views.ts:7769-7791`) |
| F-24 | **Low** | **Pond id high-water is not persisted, so a sold pond id can be reused in the same year.** `buildFishPond` allocates `uniqueNoticeId(\`POND-${yearIndex}-${ponds.length+1}\`, [...structures, ...ponds])`. After `sell_structure` removes both the structure and pond, a rebuild allocates the same `POND-<yearIndex>-<n>` (unlike the apiary high-water mark). | `build_fish_pond` → `buildFishPond`; `sell_structure` → removal | New pond reuses the removed pond id | None | Persist a pond high-water mark (mirroring `apiaryColonyHighWater`) or allocate from a monotonic sequence. | `source-verified` (`animal-enterprises.ts:1240-1245`; `apiary-gates.ts#allocateColonyId`) |
| F-25 | **Low** | **Documentation drift in `lat.md` about fish gates.** `lat.md/livestock-systems.md:135` says `fishLotConsumptionBlock` "blocks grade-C lots", but current source (and its own comment) sells grade C at 0.85×; `lat.md/environmental-systems.md:35` says fish spills quote containment per event with no caller. Also `lat.md/livestock-systems.md` says "pledged ponds are lien-gated" while `fishLienSaleGuard` operates on fish lot ids (structures use generic `lienSaleGuard`). | docs only | none | none | Correct the three `lat.md` statements to match current source. | `source-verified` (`lat.md/livestock-systems.md:135`; `lat.md/environmental-systems.md:35`; `animal-enterprises.ts#fishLotConsumptionBlock`) |

## Positive / negative regression scenarios

Each finding has one positive and one negative assertion to add to the unit suite (report only; do not add here).

**F-01 — stocked pond structure sale**
- Positive: build pond on owned field, stock 100 fingerlings, `sell_structure(pondId)` → `PRECONDITION_FAILED` with `enablingTool: 'harvest_fish_pond'`; pond, structure, inventory, cash and ledger unchanged.
- Negative: build pond, leave unstocked, `sell_structure` → `OK`, pond and structure removed, proceeds posted once.

**F-02 — pond wear economics**
- Positive: build + stock 1-acre pond, care daily for 120 nights → condition ≥ 40 (not 0) and `computeNav` delta does not lose the full 400,000c basis.
- Negative: zero-care pond wears faster than a cared pond; repair charge ≥ restored resale value (no NAV mint).

**F-03 — pond capital account**
- Positive: build 1-acre pond → ledger post debits `structures` 400,000c (not `equipment`); structure carries `costBasisCents: 400000`.
- Negative: sell at condition 100 → `gainCents: 0`.

**F-04 — stale stocked stamp after harvest**
- Positive: harvest a year-1 pond at day 20 of year 2, then `stock_fish_pond` at day 20 of year 2 → `OUT_OF_SEASON`.
- Negative: stock day 60 → `OK`; a legitimately stocked prior-year pond still harvests at day 20.

**F-05 — mortality floor**
- Positive: severely neglected pond across 300 nights → survival can fall below 40% or the floor is documented as a share; `worstNightDeaths` appears in status.
- Negative: clean pond never emits `POND_MORTALITY` for sub-threshold deaths; `openedWith` equals the pre-night count.

**F-06 — owner-operated aeration/treatment**
- Positive: opening owner-only state, oxygen 40 → `manage_fish_pond action=aerate` → `OK`, oxygen +30, cash −800.
- Negative: same pond-day repeat → `ALREADY_AERATED`, cash unchanged.

**F-07 — water shortage readout**
- Positive: curtailed supply Night → `get_fish_pond_status` returns `waterShortagePct > 0` and delivered < demand.
- Negative: no shortage → `waterShortagePct: 0`, delivered = demand.

**F-08 — activated fish harvest order**
- Positive: book + activate fish harvest order, advance one tick → order stays `active`, pond stocked, no lot.
- Negative: `harvest_fish_pond` with that active order → `OK`, one `FISH-...` lot, order `complete`.

**F-09 — shared water state**
- Positive: stock a pond through a dry spell → shared water usage increases by pond abstraction.
- Negative: removing the pond leaves water state byte-identical.

**F-10 — fire on pond structure**
- Positive: fire event on the pond structure → `get_fish_pond_status` `conditionPct` equals the structure condition, not 100.
- Negative: undamaged pond reports 100.

**F-11 — spill containment**
- Positive: `diseasePressurePct > 0` pond → quote 1,200c; a wired tool posts once and reduces pressure.
- Negative: zero disease → `contained: false`, `costCents: 0`.

**F-12 — repair quote**
- Positive: 1-acre pond status reports a per-point price equal to `pondRepairCentsPerPoint(structure)` (4,000c) or a per-structure total.
- Negative: 10-acre pond reports 40,000c/point.

**F-13 — pasture on pond field**
- Positive: `manage_pasture action=assign` on a pond field → `FIELD_UNAVAILABLE` with `enablingTool: 'get_fish_pond_status'`.
- Negative: assign pasture on a free field → `OK`.

**F-14 — sell_product redirect**
- Positive: `sell_product` for a fish lot → refusal that names `sell_fish`, not `sell_spot`.
- Negative: `sell_fish` succeeds at the graded quote.

**F-15 — harvest-ready alerts**
- Positive: mature pond with oxygen 40 → observation contains `pond:<id>:oxygen`.
- Negative: healthy mature pond emits only `harvest_ready`/grade alerts.

**F-16 — invalid manage action**
- Positive: `manage_fish_pond action='aerete'` → `VALIDATION_ERROR`, no ledger posting.
- Negative: `action='care'` → `OK`, 500c posted once.

**F-17 — notice tool names**
- Positive: oxygen alert notice message names only a registered tool (`manage_fish_pond`).
- Negative: `enablingTool` resolves to `manage_fish_pond` via the notice map.

**F-18 — carry-over inSeason**
- Positive: pond stocked prior year at day 20 → status `inSeason: true`; harvest accepted.
- Negative: fresh unstocked pond at day 20 → `stock_fish_pond` refused `OUT_OF_SEASON`.

**F-19 — residue surface**
- Positive: harvest pond of 200 survivors → `residueLb: 20` visible in status.
- Negative: pond-free farm has no residue field or NAV effect.

**F-20 — unstocked pond ageing**
- Positive: unstocked pond across 30 Nights → condition < 100 (or documented no-wear).
- Negative: stocked pond wears faster (≥ base rate).

**F-21 — dead fish guard**
- Positive: crafted `grade:'dead'` lot → `sell_fish` returns `DEAD_FISH_NOT_SALEABLE`; `donate` also refuses `UNSOUND_LOT`.
- Negative: harvested grade-C lot → `sell_fish` succeeds at 425c/lb.

**F-22 — enablingTool propagation**
- Positive: `manage_fish_pond action=aerate` on an owner-blocked state → refusal data carries `enablingTool: 'hire_worker'`.
- Negative: successful care returns `OK` and `pondId`.

**F-23 — notice volume**
- Positive: 120-night grow-out emits at most a bounded number of `POND_MORTALITY` notices and leaves room for other actionable notices.
- Negative: a mass-death night still emits the high-severity notice.

**F-24 — pond id high-water**
- Positive: build, sell, rebuild → new pond id differs from the retired id.
- Negative: two live ponds always have distinct ids (invariant).

**F-25 — documentation**
- Positive: `lat.md/livestock-systems.md` says grade C sells at the published discount.
- Negative: no doc claims a zero-caller helper is live.
