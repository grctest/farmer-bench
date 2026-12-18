# Findings and fixes - soil class ceiling, stones, lime

Severity-ranked. Evidence is **source-verified** against current `src/` unless
labelled **committed-artifact** or **historical**. No runtime probe was run: no
tests, check chain or 365-day season. Line numbers are from the current tree and
may drift by a few lines.

## Status of the previous report's findings

| Previous id | Status | Evidence |
|---|---|---|
| H1 - zoned harvest bypasses the class ceiling | **Resolved** | `harvestZone` no longer takes `soilClassMultiplier: 1`; `plantZone` now applies `soilClassYieldMultiplier(zone.soilClass ?? input.soilClass)` into `yieldPotential` (`src/farmbench/engine/crop-zones.ts`, 518-528, persisted 568). The stand potential is the cap on realised yield (`phenology.ts`, 818-824). |
| M1 - class applied at one site while the grading factor passes `undefined` | **Partially resolved** | Class now applies on both planting paths, so the split no longer bypasses the ceiling. But `soilGradingQualityFactor({ soilClass: undefined, ... })` remains at `crop-completion-harvest.ts` 919 and `observe-views.ts` 3176, and nothing attributes the class loss (see M2). |
| M2 - grading components not attributed in the observation | **Still present** | Only one aggregate `soil-grading` limiter is pushed (`observe-views.ts`, 3210-3214); no per-component split. The explain block is also unreachable for zoned stands (M2 below). |
| L1 - within-horizon lime window not labelled | **Still present** | `LimeStaleness` has no `windowDays`/`windowPolicy` (`soil-grading.ts`, 415-424). Also now a doc/code mismatch (M3 below). |
| L2 - stone sensitivity not published to the agent | **Partially resolved** | The field observation now publishes `stoneCeiling`, `stoneBruiseRiskPct`, `stoneAfterPick`, `stoneBruiseRiskAfterPickPct` (`observe-views.ts`, 3464-3479); `get_crop_guide` and `get_field_status` still do not (L1 below). |
| L3 - compaction damage effectively permanent within a run | **Still present** | Nightly relief is `* 0.999` below denitrification onset (`agronomy.ts`, 1582-1586); not disclosed in the readout (L2 below). |

Note on the prompt's claim summary (historical): it says "former H-1
(stale-lime drag unreachable) ... resolved; lime state reaches yield". The
checked-in previous report had no stale-lime H-1, and in current code the stale
lime drag reaches yield only on the whole-field harvest path, which a zoned
field cannot reach (C1). The claim is not verified.

## Resolved since previous audit

- **Zoned class ceiling (prev H1).** `plantZone` multiplies the zone class into
  `yieldPotential` and persists it on the stand
  (`src/farmbench/engine/crop-zones.ts#plantZone`, 518-528/568); `harvestZone`
  no longer hard-codes a neutral class. Opening zones carry the field class
  (`scenario.ts#buildOpeningStripZonesForField`, 365).
- **Class-ceiling provenance in `get_soil_report`.** The tool now returns
  `soilClass`, `soilClassYieldMultiplier` and `soilClassCeilingProvenance`
  (`src/farmbench/tools/registry/observe.ts`, 1088-1092).

## Open findings

### Critical

#### C1. Default zoned harvest never settles the soil-grading fold

- **Evidence (source-verified).** Every opening field is zoned
  (`src/farmbench/engine/run-config.ts#SPATIAL_DEFAULTS`, 82-86;
  `scenario.ts#buildOpeningStripZonesForField`), and `harvest_field` always
  routes a zoned field to `createZonedHarvestWorkOrder`
  (`src/farmbench/tools/registry-work-order-harvest.ts`, 258-263 and 675).
  For such orders the scheduler skips the whole-field completion
  (`src/farmbench/engine/scheduler/index.ts`, 2674-2706, guarded by
  `!(deGated && deZoned)`), so the per-zone commit is the only settlement.
  `settleZonedHarvest` (`src/farmbench/engine/crop-zone-commit.ts`, 307-685)
  builds `valueFactor` at 561-567 from quality, disease, sprout, excess N,
  contract and pollination - it never calls `soilGradingQualityFactor`. The
  lot minted by `harvestZone` (`src/farmbench/engine/crop-zones.ts`,
  1229-1486) has no stone dockage on quantity and no lime, compaction,
  deep-compaction or rooting depth term. Those factors exist only in the
  whole-field path (`src/farmbench/engine/crop-completion-harvest.ts`,
  918-952 folded at 1369; stone dockage 911-916 folded at 1427).
- **Impact.** On the opening zoned farm (and any zoned field) the "ceiling no
  management can erase" is only the class multiplier stamped at planting
  (plus the potato/pumpkin bruise overlay). Compaction (-25% cap), stone
  dockage (up to -18% value and quantity for root crops), stale lime (-3%) and
  deep compaction (-8%) never change a zoned harvested lot. This is the main
  reason the lens cannot be exercised on the opening farm. Unzoned fields
  (e.g. a newly purchased parcel, `land-auctions.ts#fieldForParcel`) still use
  the whole-field path and do settle the fold.
- **Fix.** In `settleZonedHarvest`, call
  `soilGradingQualityFactor({ soilClass: zone.soilClass ?? field.soilClass,
  compaction: zoneSoil.compaction ?? field.compaction ?? 0,
  deepCompaction: field.deepCompaction, rootingDepthCm: field.rootingDepthCm,
  stoneLoad: isStoneSensitiveCrop(cropId) ? field.stoneLoad : undefined,
  cropId, lime: limeStaleStatus({...}), waterFilledPoreSpace:
  dynamicWaterFilledPoreSpace(zoneSoil), saturation: zoneSoil.saturation })`,
  fold it into `valueFactor`, and multiply the lot quantity by
  `(1 - stoneDockage)`. Add a unit test asserting a single-zone field settles
  the same lot value/quantity through the whole-field and zoned paths.

### High

#### H1. Zoned harvest posts no harvester stone damage

- **Evidence (source-verified).** The stone strike (seeded
  `stoneDamageProbability`, 8,500c × load repair, machine condition loss)
  lives in `postHarvestLedger`
  (`src/farmbench/engine/crop-completion-harvest.ts`, 475-552, roll at
  498-551), called only at 1647 from the whole-field `applyHarvestCompletion`.
  `settleZonedHarvest` and `harvestZone` contain no stone roll and no repair
  posting.
- **Impact.** Stones never damage machinery on a zoned field, so on the
  opening farm the stone-pick tree has no machinery payoff and the "stones
  damage work" stage is unobservable. (An unzoned purchased field still posts
  the strike through the whole-field path.)
- **Fix.** Extract the block into a shared
  `settleHarvesterStoneDamage(state, order, field, crop, clock, seed)` helper
  and call it once per harvested field from the zone commit (idempotent via a
  `stones.damage:<order>:<field>:<year>` key), or from `settleZonedHarvest`
  for the final zone of an order.

#### H2. Zoned lime is free, unstamped and applied to every zone

- **Evidence (source-verified).** `applyLimeToZones`
  (`src/farmbench/engine/spatial-nutrients-spray-health.ts`, 1121-1160) only
  mutates zone soil pH and returns a log. `applyZoneDECommit`'s lime branch
  (`src/farmbench/engine/crop-zone-commit.ts`, 1369-1387) writes those zone
  soils and returns - no inventory consumption, no ledger entry, no
  `field.lime` stamp. The only code that does all three is
  `applyLimeWorkOrder` (`src/farmbench/engine/crop-operations.ts`, 684-792:
  inventory 702-738, ledger 753-772, stamp 776-790), reached only from
  `applyCropWorkOrderCompletion`
  (`src/farmbench/engine/crop-completion.ts`, 1763-1765), which is skipped on
  zoned fields. The post-pass fan-out (`scheduler/index.ts`, 2657-2669)
  iterates **every** field zone and the lime branch targets each one, so a
  one-zone lime order applies the full rate field-wide.
- **Impact.** Lime stock never decreases and no fertilizer cost is booked
  (free input, repeatable); `get_soil_report` keeps saying
  `lime.status: none`; the staleness clock never starts; zone pH is over-lifted
  relative to what was paid; and the field-level pH that drives agronomy and
  lime advice does not move.
- **Fix.** Settle lime once, on the final committed zone: consume
  `tonsPerAcre * order.acres` from inventory, post the fertilizer/inventory
  entry, stamp `field.lime` (`status`, `appliedYearIndex`, `appliedDay`,
  `spreaderId`) and update the field pH mean, then apply the per-zone pH only
  to zones in the order scope. Alternatively exclude `lime_soil` from zone
  fan-out and let `applyLimeWorkOrder` run once. Add a test that a zoned lime
  order lowers lime inventory and stamps `field.lime`.

#### H3. Wet-pass compaction does not accrue through zoned commits

- **Evidence (source-verified).** `compactionAfterPass` has exactly two
  callers: whole-field till (`src/farmbench/engine/crop-operations.ts`, 1837)
  and whole-field plant (`src/farmbench/engine/crop-completion.ts`, 1202).
  The zoned plant commit (`crop-zone-commit.ts`, 780-1004) and zoned till
  commit (`scheduler/zone-commit.ts`, 90-211) never touch `field.compaction`.
  The scheduler skips whole-field plant completion for zoned fields
  (`scheduler/index.ts`, 2674-2706), so planting never compacts; the only
  surviving compaction writer is an **unzoned** till order on a zoned field,
  which still runs `applyFieldOperationCompletion` at 2588-2594. Nightly
  agronomy only relieves compaction (`agronomy.ts`, 1579-1586).
- **Impact.** On zoned fields the persona's central action - planting,
  especially into wet ground - carries no compaction cost, and zone-scoped
  tillage carries none either. Compaction only rises there if the agent happens
  to book an unzoned till (or works an unzoned field).
- **Fix.** Call `compactionAfterPass` in the zoned plant and till commits with
  the same machine-physics inputs (`machinePhysicsForOrder`) and allocate the
  delta by zone fraction; then C1 prices it at harvest.

### Medium

#### M1. Class ceiling bypassed when a zone has no `soilClass`

- **Evidence (source-verified).** `plantZone` falls back to
  `input.soilClass` (`crop-zones.ts`, 518-519), but both call sites omit it
  (`crop-zone-commit.ts`, 868-921 and 922-973; `replantZone` delegates at
  1082). `define_management_zones` plan rows make `soilClass` optional
  (`advanced-systems.ts`, 2673-2694) and `buildFieldZonesFromPlan`
  (`field-zones.ts`, 382-391) copies only what the plan names, replacing the
  opening zones that did carry the class.
- **Impact.** Redefining zones from a plan silently sets the class multiplier
  to 1 for every zone - management erases the ceiling.
- **Fix.** Pass `soilClass: field.soilClass` at every `plantZone`/`replantZone`
  call site and default `soilClass` to the field class in `createFieldZones`
  for plan-defined zones.

#### M2. No grading attribution, and the only explain block is unreachable on zoned stands

- **Evidence (source-verified).** `harvestExplainView`
  (`observe-views.ts`, 2970-2976) returns `undefined` when `field.cropStand` is
  absent, which is every zoned field (stands live on zones). Its grading entry
  is one aggregate limiter (`soil-grading`, 3210-3214) built with
  `soilClass: undefined` (3176), so class, compaction, stone and lime shares
  are never itemised. `get_zone_detail` (`observability.ts`, 1221-1360)
  publishes no stand quality or potential.
- **Impact.** The agent cannot see which grading component costs what, and on
  zoned fields it gets no explain block at all.
- **Fix.** Build the explain from `zone.cropStand` per zone and add a
  `soilGradingSplit` (`class`, `compaction`, `stone`, `lime`, `deepCompaction`,
  plus `windowPolicy`) to both the field and zone reads.

#### M3. Lime staleness window contradicts the docs and marks fresh lime stale

- **Evidence (source-verified).** `LIME_STALE_DAYS_WITHIN_HORIZON =
  round(LIME_AUDIT_HORIZON_DAYS * 0.75) = 274` (`soil-grading.ts`, 397-399),
  while `lat.md/crops.md` line 19 states `round(1.5 × 365)` = 548. The clock
  starts at application, so day-1 lime is stale by day 275, inside the same
  season, and loses 3% at harvest (497-499, 523-548). The result carries no
  `windowDays`/`windowPolicy`.
- **Impact.** A correct early lime application is punished before harvest,
  and an agent reading the docs plans around a different window than the code
  uses.
- **Fix.** Do not apply the stale drag to lime applied in the current
  crop-year (or require `seasonsSinceApplication >= 1`), add `windowDays` and
  `windowPolicy: 'within-horizon' | 'published-3-season'` to `LimeStaleness`,
  and align `lat.md/crops.md` with the constant.

#### M4. Zone-level orientation is missing on zoned fields

- **Evidence (source-verified).** `get_zone_detail` returns
  `stage: field.cropStand?.stage ?? null` (null for zoned stands, whose stand
  lives on `zone.cropStand`),
  `yieldPotentialPct` from the zone row, and no `zone.soilClass`, no
  `zone.cropStand.yieldPotentialPerAcre`/`cumulativeQuality`, and no zone soil
  pH/compaction/stone (`observability.ts`, 1221-1360). `get_field_status`
  publishes `soilClass` (600) but not the multiplier, while the observation
  does (`observe-views.ts`, 3460-3462).
- **Impact.** The agent cannot tell which zone is capped, what its settled
  potential is, or how lime/compaction changed its soil - the exact decisions
  this lens is about.
- **Fix.** Add `soilClass`, `soilClassMultiplier`, stand
  `yieldPotentialPerAcre`/`cumulativeQuality`, and zone-soil
  pH/compaction/stone to `get_zone_detail`; add `soilClassMultiplier` and the
  stone ceiling/risk to `get_field_status`.

#### M5. The soil-class table has no registered provenance

- **Evidence (source-verified).** `soilClassYieldTableProvenance` calls
  `evidenceStatusFor('soil_class_yield_mult_A')` (`soil-grading.ts`,
  69-79). `SOURCE_REGISTER` (`src/farmbench/catalog/source-register.ts`) has
  no `soil_class_yield_mult_*` row and neither does the provisional register,
  so `evidenceStatusFor` returns `untracked`
  (`catalog/evidence-status.ts`, 52-63), while the catalog itself says
  `estimate / low confidence` (`catalog/data/realism/grading.json`). Unit
  tests assert `provisional`
  (`tests/unit/runner/soil-nutrient-dispatcher.test.ts` 100;
  `tests/unit/engine/soil-planting-rewards.test.ts` 837).
- **Impact.** The one lens constant that is now live end-to-end publishes an
  `untracked` status in the tool and contradicts its own tests.
- **Fix.** Register the five rules (or one representative id) in
  `SOURCE_REGISTER`/`PROVISIONAL_REGISTER` as estimate/low, or derive the
  status from the rule's own `provenance` field.

### Low

#### L1. Stone sensitivity and ceiling absent from `get_crop_guide` and `get_field_status`

- **Evidence (source-verified).** `stoneDockageSensitivityForCrop`,
  `STONE_CEILING_BY_CROP` and `stoneCeilingByCrop` exist in `soil-grading.ts`
  (312-362); `get_crop_guide` (`observability.ts`, 1674-1982) and
  `get_field_status` (600-654) do not publish them. Only the observation does
  (`observe-views.ts`, 3464-3479).
- **Fix.** Add `stoneSensitivity`, `stoneCeiling`, current load and bruise
  risk to both tools.

#### L2. Compaction relief and deep-compaction carryover are advisory

- **Evidence (source-verified).** Nightly relief is `* 0.999`
  (`agronomy.ts`, 1582-1586), roughly 30% over 365 dry nights and less in a wet
  year, and is not stated in the readout. `deepCompactionCarryover`
  (`soil-grading.ts`, 150-207) is documented as feeding
  `soilGradingQualityFactor`, but its only caller is the alert projection
  (`observe-alerts.ts`, 2798, 3018); no year-boundary state write persists the
  carry.
- **Fix.** Publish the relief rate and expected season cost in the field
  readout; either persist the carryover at rollover or relabel the helper
  advisory in its doc comment and alert.

#### L3. `soilCeiling` is dead state

- **Evidence (source-verified).** Written only by
  `applyPlantCompletion` (`crop-completion.ts`, 1241-1244), read only by
  `assertStateInvariants` (`state/invariants-foundation.ts`, 95-98); no tool,
  observation or settlement reads it, and the zoned path never writes it.
- **Fix.** Write and publish it from the zone path, or delete the field and
  its invariant.

#### L4. Lime retest date differs between reads

- **Evidence (source-verified).** `get_soil_report` sorts completed tests by
  `sampledAt` for its retest (`observe.ts`, 1094-1104); harvest uses
  `availableAt` (`crop-completion-harvest.ts`, 917) as does
  `fieldDecisionProjection` (`observe-alerts.ts`, 3434).
- **Fix.** Use `availableAt` in all three.

#### L5. `compactionUplift` doc says it is not read by settlement

- **Evidence (source-verified).** The comment at `soil-grading.ts` 125-134
  says "`compactionUplift` is advisory and not read by settlement", but
  `soilGradingQualityFactor` calls it at 526-532 and that factor settles at
  harvest (`crop-completion-harvest.ts`, 1369).
- **Fix.** Correct the comment to describe the two consumers, or remove the
  call if it is meant to be advisory.

#### L6. Duplicate slope derivation

- **Evidence (source-verified).** `slopePctForField`
  (`src/farmbench/engine/soil.ts`, 1373-1381) is the shared helper, but
  `observe-views.ts` 3585-3590 re-implements the same class-prefix formula
  inline before calling `phosphorusPotassiumRunoffKgHa`.
- **Fix.** Call `slopePctForField(field)` in the observation.

#### L7. `paybackBeyondHorizon` has no production caller

- **Evidence (source-verified).** The branch exists only when
  `staleAfterDays === LIME_STALE_DAYS` (`soil-grading.ts`, 442-457), and no
  caller in `src/` passes `staleAfterDays`; only tests do.
- **Fix.** Plumb an explicit three-season request (e.g. a tool flag) or remove
  the field and its disclosure.

## Checked and working (with path caveats)

- Class multiplier is applied at planting on the whole-field path
  (`crop-completion.ts`, 834/1051-1059/1146) and the zoned path
  (`crop-zones.ts`, 518-528/568), and caps realised biological yield
  (`phenology.ts`, 818-824).
- `compactionUplift`/`compactionYieldFactor` and stone dockage/damage are real
  and settle - but only on the whole-field harvest path
  (`crop-completion-harvest.ts`, 499-552, 911-952, 1369, 1427), which a zoned
  field cannot reach.
- `limeStaleStatus`/`limeStalenessYieldFactor` are wired into that same
  whole-field fold; a fresh soil test clears the stamp.
- Zoned planting now applies the class multiplier; the remaining zoned gaps
  are the harvest fold (C1), stone damage (H1), lime settlement (H2) and
  compaction accrual (H3).
