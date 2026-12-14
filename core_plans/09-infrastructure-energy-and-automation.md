# Core plan 09 - Infrastructure, energy and automation

> **Bundle:** digest C21 - 25 audits (9 automation assets, 4 energy sites, 11 infrastructure assets, 1 logistics receiver).
> **Evidence:** 202 findings - C2 H14 M71 L115. Source-verified; runtime never re-probed.
> **Read with:** `core_proposals/05-infrastructure-power-automation.md`, plans 01 (machinery), 07 (seams), 10 (processing/perennials).
> **CORE_BACKLOG modules in scope:** infrastructure-assets, automation, power-system, water-rights, manure-management, info-sensors, storage-logistics, scoring, observe, community.

## 1. Why this bundle

Long-lived assets with a lifecycle: build, wear, service, fail, storm damage, sell.
The audits show the lifecycle authorities disagree - service re-bills, the overdue
clock forgets the inspection day, storm stamps dedupe by event family, a sold
asset keeps its NAV or its rule. Automation adds a second layer: the Night effect
often does not do what the asset says it automates, and the provider schema hides
the arguments the handler needs. One context can hold all of it because the same
handful of files (`automation-assets.ts`, `infrastructure-assets.ts`,
`infrastructure-service.ts`, `power-system.ts`, `diversified-enterprises.ts`)
recur in every cluster.

## 2. Evidence base

| Slice | Audits | Severity | Richest |
|---|---|---|---|
| Automation | 9 | H2 M? L? | all nine share the same lifecycle defects |
| Energy | 4 | | wind-turbine (12), solar-array (11) |
| Infrastructure | 11 | | pump and generator (10 each), gate (9), flower-cooler (8, the only 2 Criticals) |

Severity inconsistency to reconcile: the overdue-clock defect is High in flower-cooler/gate/generator/pump but Low in culvert/ditch/fence/field-entrance/lane - it is one defect (K4) at the higher severity.

## 3. Shared root causes

1. **Asset lifecycle authority split** - wear, service price, condition and binding filters disagree (`automation-assets.ts`).
2. **Description-derived provider schemas** (`fallbackInputSchema` + `mutationToolArgKeys`) hide handler arguments.
3. **Overdue clock ignores the inspection day** and the risk draw omits the year.
4. **Storm damage dedupes on the catalog definition id**, not the occurrence.
5. **Persisted state with no reader** - service factor, automation credit, nominal catalog authority.
6. **Year-stamped once keys and year-blind settlement windows.**
7. **Notice-code map points at the wrong tool.**

## 4. Work packages

### WP-I01 Flower cooler: one NAV carrier and a clean sale (P0)
- **Problem:** One physical cooler carries two NAV marks - the structure's 500,000¢ `fullResaleValueCents` and the linked infrastructure asset's 400,000¢ registration basis - both in the structures bucket; `sell_structure` removes the structure but neither the linked asset nor its NAV, so a rebuild throws on the stale asset id. A failed cooler asset does not accelerate spoilage.
- **Evidence:** `infrastructure/flower-cooler#FC-C1`, `#FC-C2`, `#FC-H1`, `#H-01`.
- **Files:** `infrastructure-assets.ts#buildFlowerCoolerStructure` (596-645), `#flowerCoolerSpoilageFactor` (1192-1196), `#postFlowerCoolerOperatingCost` (687-731), `infrastructure-service.ts` (92), `scoring.ts#collectRawSums` (818-830), `structures.ts#sell_structure` (173-337).
- **Change:** Give the cooler one NAV carrier (zero the linked asset in `infrastructureAssetNavValueCents` or reduce the structure basis to the residual); delete the linked asset on structure removal and re-apply derates; drive spoilage and operating cost from one service predicate.
- **Acceptance:** after an empty-cooler sale NAV equals cash + proceeds, no asset remains and a rebuild succeeds; a failed asset at structure condition 100 spoils faster than a healthy one; one cooler contributes one NAV mark.

### WP-I02 Automation maintenance: pro-rate the repair and guard 100% (P1)
- **Problem:** `serviceAutomationAsset` charges the full repair price every ~100-night wear cycle while `chargeAutomationAnnualMaintenance` also posts the annual fee, so a working asset costs ~3.65x the advertised maintenance (up to ~837k/yr on an 180k asset). The tool refuses a 100%-condition repair but the engine function does not.
- **Evidence:** `automation/auto-feeder#AF-M2`, `#AF-L7`, `robotic-milker#RM-M2`.
- **Files:** `automation-assets.ts#serviceAutomationAsset` (530-571), `#chargeAutomationAnnualMaintenance` (469-527), `automation-profiles.ts` (68-78), `operations.ts` (758-764).
- **Change:** Pro-rate the repair to the condition restored or fold one repair per crop year into the annual charge; move the 100% guard into `serviceAutomationAsset`.
- **Acceptance:** two repairs in one year cost less than 2x the annual fee while the annual charge posts once; a direct engine call at 100% refuses while a worn asset repairs.

### WP-I03 Per-asset automation effects must honour the model they automate (P1)
- **Problem:** Flat or unguarded mutations instead of the state predicate: the scraper deletes 40% of the herd manure pool with no destination or ledger entry; irrigation auto-activation reserves the automation id as a machine and is paused the same tick; the feeder ignores feed-safety holds; the milker stamps dry/zero-head herds and always counts applied; the dryer plans every wet lot at full Night capacity; the frost heater runs every Night regardless of frost; the camera deters at full share while unbound; the egg collector creates a contaminated lot no tool can lawfully dispose of.
- **Evidence:** `auto-scraper#AS-H1`, `irrigation-controller#IC-H1`, `auto-feeder#AF-M5`, `egg-collector#EG-M1`.
- **Files:** `automation-effects.ts#autoScraping` (339-366), `#autoFeed` (93-180), `#autoMilking` (297-336), `#autoGrainDrying` (589-797), `#autoVentilation` (369-400), `#autoEggCollection` (188-295), `automation.ts` (652-682), `scheduler/index.ts` (1001-1035), `farm-security.ts#theftDeterrenceFactor` (469-509).
- **Change:** Route scraped mass through `removeManureFromPool` plus a storage credit; bind the real pivot or leave the order proposed; skip held/contaminated feed; scope milking to lactating herds and return unchanged input when nothing changed; carry one hour/bushel budget across dryer lots; gate the heater on the frost seam; require a serviced bound camera; stamp `eggContaminationPct` and name a disposal tool.
- **Acceptance:** a held lot is untouched and a contaminated lot is disposable; a warm Night runs no heater and causes no wear; three lots never exceed one Night of dryer capacity; a failover battery path applies no water through a failed pump.

### WP-I04 Infrastructure overdue clock and risk draw (P1)
- **Problem:** `infrastructureOverdueDays` derives the origin year from `lastInspectedYearIndex` but never reads `lastInspectedDay`, so a late inspection leaves up to 365 phantom overdue days and saturates failure risk even at condition 100; the inspection RNG coordinate omits `yearIndex` while the Night draw includes it.
- **Evidence:** `infrastructure/gate#H-01`, `culvert#INF-01`, `pump#H-01`, `flower-cooler#H-01`.
- **Files:** `infrastructure-service.ts#infrastructureOverdueDays` (103-115), `infrastructure-assets.ts` (920-926, 3236-3246).
- **Change:** Compute the next due ordinal from the last inspection ordinal and return `max(0, current - due)`; add `yearIndex` to the inspection phase coordinate.
- **Acceptance:** inspected day 200, next year day 10 → overdue 0; never inspected → grows exactly 365/year; the same day in two years draws differently for different risk states.

### WP-I05 Storm damage: occurrence stamp, honest notice, NAV test (P1)
- **Problem:** `applyStructureWeatherDamage` dedupes on the catalog definition id (not the occurrence) and never clears the stamp, so each event family damages an asset once per run even after repair; the notice sums structure write-down cents while counting asset ids; the committed NAV test expects a failed asset to mark at 0 although the formula yields 99,000¢.
- **Evidence:** `infrastructure/gate#H-02`, `pump#H-02`, `gate#L-02`, `gate#L-03`.
- **Files:** `infrastructure-assets.ts#applyStructureWeatherDamage` (1349-1442), `events.ts` (1192-1198), `state/record-state.ts` (127-139), `scoring-nav-helpers.ts` (35-48).
- **Change:** Stamp `event.id` (occurrence) or clear the stamp on repair/construct; include asset cents or publish `assetWriteDownCents`; reconcile the test with the formula.
- **Acceptance:** two hail occurrences both damage and replaying one is a no-op; the notice write-down equals the NAV delta; the failed-asset mark matches the documented formula.

### WP-I06 Farm security controls: patrol, standing, cap (P1)
- **Problem:** `theftNight` calls `theftDeterrenceFactor` without a site, so the patrol ×0.9 bonus never reaches realised loss; an investigated alarm re-pays +2 standing every 7-day notice window because alarms are retained to the 12-record cap; expired controls are never pruned but occupy that cap; persisted site ids are unvalidated.
- **Evidence:** `infrastructure/farm-security-controls#S-H1`, `#S-H2`, `#S-M1`.
- **Files:** `farm-security.ts#theftDeterrenceFactor` (493-500, 214-216, 322-333, 478-489), `finance/transfers-night.ts` (210-212), `community.ts` (1160-1213, 1374-1385), `invariants-extra.ts` (1719-1756).
- **Change:** Resolve the patrolled site in the Night call; stamp the alarm's standing effect once; prune expired controls before the cap check; validate sites through a pure helper.
- **Acceptance:** one fresh patrol lowers the next theft loss by 10% and an expired one does not; investigating one alarm moves standing exactly once; a 13th install succeeds after expiry.

### WP-I07 Infrastructure failure consequences by kind (P1)
- **Problem:** Consequences are applied by kind-blind or missing predicates: pasture refuses for any failed asset (a failed grain bin blocks grazing) while a bound irrigation order still delivers water after the pump fails even though the Night notice claims it was blocked; the fence rule is published as field-work blocking although source only blocks pasture and raises theft.
- **Evidence:** `infrastructure/pump#H-03`, `culvert#INF-03`, `fence#INF-04`.
- **Files:** `housing.ts#validatePastureAssignment` (588-603), `infrastructure-assets.ts#failedInfrastructureKinds` (1236-1247), `#applyPumpDependentOrderExposure` (2844-2882), `water-rights.ts#applyIrrigateCompletion` (1670-1830), `lat.md/land-water.md`.
- **Change:** Gate irrigation completion on the pump/well predicate (or pause the bound order on failure); filter the pasture gate to fence/gate/access kinds; correct the published fence rule.
- **Acceptance:** a bound order applies no water after the pump fails while a healthy pump settles unchanged; a failed grain bin allows pasture and a failed fence refuses it with the repair tool.

### WP-I08 Provider schemas must expose handler arguments (P1)
- **Problem:** `fallbackInputSchema` keeps only argument words appearing in the description, so `linkedId` (buy_automation) and `assetId` (set_automation) are invisible; `report_grid_outage` reads `cause`/`extend` and advertises `extend=true` although the closed key set rejects them and the provider filter drops `days`; two assets share the `security` rule kind so an unbound rule resolves to neither with only the hidden `assetId` as disambiguator.
- **Evidence:** `automation/auto-feeder#AF-M3`, `#AF-M4`, `generator-auto-transfer#GN-M1`, `security-camera#SC-M1`.
- **Files:** `tools/registry.ts#mutationToolArgKeys` (347-368), `#fallbackInputSchema` (390-420), `#validationSchemaFor` (242-261), `operations.ts#buy_automation` (673-715), `#set_automation` (387-522), `#report_grid_outage` (834-872), `automation-profiles.ts` (159-170), `automation-assets.ts#assetForRule` (372-396).
- **Change:** Name the keys in descriptions or hand-write the schemas; declare `cause`/`extend` (and surface `days`) or delete the dead reads and the advertised sentence; give the two security assets distinct rule kinds and have the advisory name `assetId`.
- **Acceptance:** `exportToolSchemas()` contains `linkedId` for buy_automation and `assetId` for set_automation; `{days:2}` then `{extend:true, days:5}` keeps the cause and the larger count while `{days:0}` is refused; with both security assets an `assetId`-bound rule executes the named one.
- **Coordination:** generalises to every schema-less mutation tool - see plans 02 (WP-L12) and 10.

### WP-I09 Automation labour credit and upkeep from condition/binding (P2)
- **Problem:** `automationLabourHoursForState` reduces over every installed asset with no `conditionPct` or enabled-rule filter, `chargeAutomationLabourNight` posts the still-required hours every Night, and `overheadReserveHoursForState` subtracts the net saving - so a worn or unbound asset both frees reserve and costs upkeep.
- **Evidence:** `automation/auto-feeder#AF-M1`, `robotic-milker#RM-M3`, `security-camera#SC-M3`.
- **Files:** `automation-assets.ts#automationLabourHoursForState` (431-459), `automation.ts#chargeAutomationLabourNight` (231-274), `scheduler/capacity.ts#overheadReserveHoursForState` (533-565).
- **Change:** Compute both credit and charge from assets with `conditionPct > 0` that are in `boundAssetIdsForRules(state)` (optionally scale by condition).
- **Acceptance:** worn/unbound → `netHoursSavedPerDay: 0`, no upkeep posting, reserve unchanged; a serviced bound asset keeps today's numbers.

### WP-I10 Energy conversion: occupied fields and staged conversion (P2)
- **Problem:** `convertFieldToEnergy` refuses only `cropStand`/`energyUse`, so a field with a perennial block, easement, fish pond, pasture lease, intercrop or protected structure converts while both enterprises keep records and NAV; land-enterprise and pasture paths still accept an energy field; a partial-acre conversion writes whole-field `energyUse`, stopping every remaining acre.
- **Evidence:** `energy/solar-array#EN-SOL-01`, `#EN-SOL-02`, `wind-turbine#EN-WIN-01`, `#EN-WIN-02`.
- **Files:** `diversified-enterprises.ts#convertFieldToEnergy` (651-660, 741-749, 789), `land-enterprises.ts#enrollLandEnterprise` (760), `agronomy.ts` (1302).
- **Change:** Refuse `FIELD_OCCUPIED` per seam with reason and enabling tool; add `energyUse === undefined` to the land-enterprise filter and pasture assignment; refuse partial conversion until partial land use is modelled (or persist `energyUse.acres`).
- **Acceptance:** an occupied field refuses and leaves ledger/cash/structures/fields identical; a 1-acre conversion on 40 acres leaves 39 plantable, or a staged request posts nothing.

### WP-I11 Energy settlement ownership window and export receivable (P2)
- **Problem:** Contract settlement sums the full weather year and floor regardless of `installedDay`, has no Night caller and no deadline notice, and a skipped year is silently forfeited; export kWh is a standing receivable cashed only by a second explicit call, with no alert while the meter is positive.
- **Evidence:** `energy/solar-array#EN-SOL-03`, `#EN-SOL-04`, `power-export-meter#EN-PE-02`, `biogas-digester#EN-BG-05`.
- **Files:** `diversified-enterprises.ts#settleEnergyContracts` (883-919), `diversification.ts` (270-273), `power-system.ts#settlePowerExport`, `observe-views.ts` (1346-1357), `operations.ts` (921).
- **Change:** Derive the summation window and floor from days owned (or refuse until a full year elapsed); add a year-end notice naming the settlement tool; raise a notice when the meter is positive (optionally auto-settle the last grid-up Night under the once key).
- **Acceptance:** a day-200 site settles 166 days with a prorated floor and a year-end notice appears; a positive meter produces a notice with the enabling tool, cleared by settlement.

### WP-I12 Persisted service factors and drainage-outlet state (P2)
- **Problem:** `field.infrastructureServiceFactor` is persisted but nothing reads it (only drainage's factor is consumed); the controlled-drainage retention ramp reaches soil water and status but the effective coefficient always sees age 0, applying 0.35 where status shows 0.60; `setDrainageBlocked` validates but persists nothing, and outlet fields are outside the drainage invariant.
- **Evidence:** `infrastructure/gate#M-02`, `culvert#INF-02`, `controlled-drainage-outlet#CD-M1`, `#CD-L1`.
- **Files:** `infrastructure-service.ts#applyInfrastructureServiceDerates` (265-290), `tile-drainage.ts#outletControlFactor` (8-18, 170-177), `water-operations.ts#controlledDrainageRetention` (763-777), `#setDrainageBlocked` (738-761), `invariants-extra.ts` (2068-2130).
- **Change:** Consume the general factor in a real service gate or stop persisting it; resolve retention once with the clock and thread it into `effectiveDrainageCoefficientMmPerDay`; make `setDrainageBlocked` write; add the four outlet bounds to the invariant.
- **Acceptance:** after 30 controlled days status and the coefficient both read 0.60; a direct engine call persists `outletBlocked`; invalid outlet records fail validation.

### WP-I13 Infrastructure tool surfaces (P2)
- **Problem:** Registration enforces neither the 100-asset cap nor field existence (the invariant throws next Night as a harness error); the description promises caller control of condition/due day/repair cost that the handler discards; the refuel deadline names the machine `refuel` instead of `refuel_generator`; the generator asset-watch row reports no affected service and points at the structure readout.
- **Evidence:** `infrastructure/gate#M-01`, `generator#L-04`, `generator#L-05`.
- **Files:** `tools/registry/infrastructure.ts` (140-228, 289-349), `infrastructure-assets.ts` (282, 733-774, 3076-3078), `observe-alerts.ts` (878-886), `observe-views.ts` (1947-2051), `machinery-logistics.ts` (831).
- **Change:** Refuse both cases at the boundary before posting; reword the description; name `refuel_generator`; add a power affect and point the healthy row at `get_power_status`.
- **Acceptance:** the 101st registration is rejected with no cash movement and a typo'd field id is refused; the deadline clears only after refuelling; a failed generator row shows a power affect and the repair tool.

### WP-I14 Construct completion restores the asset (P2)
- **Problem:** `construct_infrastructure` is stamped at order creation but `applyFieldOperationCompletion` returns unchanged for that kind; only `repair_infrastructure_asset` with the completed order id applies +10, so the order's fuel/wear/labour are spent with no asset change and no notice.
- **Evidence:** `infrastructure/gate#M-03`, `pump#M-03`.
- **Files:** `registry-work-orders.ts` (403-433), `crop-operations.ts` (1592-1596), `tools/registry/infrastructure.ts` (289-349).
- **Change:** Apply `applyInfrastructureConstruction` from the completion path, or emit a completion notice naming the order id and repair tool.
- **Acceptance:** one completed order gives exactly +10 with no second call; a failed/cancelled/replayed order gives nothing.

### WP-I15 Automation lifecycle references (P2)
- **Problem:** The worn-out notice maps to `buy_automation` (which refuses a duplicate) instead of `service_automation`; `sell_automation` removes the asset but leaves its bound rule enabled, so the advisory repeats.
- **Evidence:** `automation/auto-feeder#AF-L4`, `#AF-L6`.
- **Files:** `observe-alerts.ts` (3811), `automation-assets.ts` (573-640, 814, 823).
- **Change:** Map the notice to service; cancel/disable bound rules on sale or emit a `set_automation` notice.
- **Acceptance:** the worn notice resolves to service; no repeated advisory after a sale while unrelated rules stay.

### WP-I16 Automation advisory, status and no-op notes (P2)
- **Problem:** The advisory has no `enablingTool` and conflates buy/service/herd mismatch (it can suggest an `assetId` the schema does not expose); status omits the last Night execution; several no-op notes name no tool or stay silent; unlinked assets apply farm-wide with no scope shown; effect details are unreported (no replay marker for the feed draw, provisional dryer fallback, camera loss share saturating, generator fuel from capacity not load, collect gate vs Night predicate).
- **Evidence:** `automation/auto-feeder#AF-L1`, `#AF-L2`, `ventilation-controller#VC-L2`, `robotic-milker#RM-L1`.
- **Files:** `automation.ts` (702-710), `operations.ts` (779-829, 929-930), `automation-effects.ts` (81-90, 108-109, 145-155, 388-390, 424-434, 684-703), `automation-assets.ts` (333-340), `power-system.ts` (334-356), `registry-livestock.ts` (1285).
- **Change:** Attach tool hints to every advisory/no-op note, publish `lastAutomationNight`, show link scope (or require `linkedId`), align the collect and Night predicates, report effect details.
- **Acceptance:** every advisory and no-op names a valid tool; status shows the last Night and its wear delta; a linked asset stays scoped.

### WP-I17 Energy NAV delta, export bucket and status (P2)
- **Problem:** `energyNavDeltaCentsPerAcre`/`digesterNavDeltaCents` include a year of revenue while NAV moves by resale − capital − liability, using different formulas per enterprise; the export receivable is not priced into NAV; status publishes `conditionFactor` beside NAV fields as if it priced the asset; several surfaces are nominal or dead (export slice gated on a value that is exactly 0, unread `site` arg, copy-pasted clear-sky constant, uncalled `catalogPowerPrices`, incomplete refusal metadata).
- **Evidence:** `energy/biogas-digester#EN-BG-02`, `#EN-BG-06`, `solar-array#EN-SOL-05`, `#EN-SOL-06`, `#EN-SOL-08`, `wind-turbine#EN-WIN-06`, `#EN-WIN-07`, `#EN-WIN-11`, `power-export-meter#EN-PE-01`, `#EN-PE-03`.
- **Files:** `diversified-enterprises.ts#energyNavDeltaCentsPerAcre` (384-400), `#digesterNavDeltaCents` (1035-1042), `#energyCapacityFactor` (123-126), `scoring.ts#computeNav` (603-611, 1225-1236), `power-system.ts` (28-53, 68-86, 596-616, 695-704), `observe-views.ts` (1346-1357), `weather.ts` (354), `diversification.ts` (133-144, 476-504), `operations.ts` (919-931), `input-schema-fallbacks.ts` (98).
- **Change:** Publish the measured `computeNav` difference (or rename to `seasonMarginCents`); add a signed export-receivable sub-bucket or force settlement before scoring; label generation vs NAV condition basis; fix the dead surfaces and metadata.
- **Acceptance:** `navDeltaCents` equals the measured NAV difference for energy and digester; a 10,000 kWh meter scores 80,000¢ higher and settling moves value with no net change; a digester-only farm gets the export slice; a catalog price changes the posted credit.

### WP-I18 Biogas enterprise seams (P1)
- **Problem:** The 100-head gate runs only at build while settlement pays a flat 1,000,000¢ contract regardless of live head (digestate floors at 1 kg), so selling the herd leaves the payment intact; digestate is applied without manure setback/winter assessment, window or violation record; the revenue report overwrites the engine net cash with gross and digestate value is debited twice; structure capacity is a build-time head count.
- **Evidence:** `energy/biogas-digester#EN-BG-01`, `#EN-BG-03`, `#EN-BG-04`, `#EN-BG-07`.
- **Files:** `diversified-enterprises.ts#buildDigester` (1082-1094), `#settleBiogasRevenue` (1234-1255), `#applyDigestate` (1513-1622), `#digesterNavDeltaCents`, `manure-storage.ts#applyFinishedCompost` (984-1064), `diversification.ts` (356-378, 531).
- **Change:** Gate settlement on live head (or document the flat contract and add a maintenance/permit obligation); route digestate through the shared manure gates; report true net cash and expense fertilizer once; report nameplate and live head distinctly.
- **Acceptance:** a 0-head settlement refuses or pays only the documented floor; a winter in-setback application applies reduced nutrients and records one violation; reported net cash equals the ledger delta.
- **Coordination:** overlaps plan 07 WP-S15 (digestate nutrient math); one owner for `applyDigestate`.

### WP-I19 Wind economics calibration (P1)
- **Problem:** `ENERGY_ECONOMICS.wind` (160,000¢/acre at 8¢/kWh) implies ~18,400 kWh and multiplier ~1.0 at a 6 m/s mean, but the daily draw averages ~3.5-4 m/s (multiplier ~0.58-0.67, ~88-98k/acre), so the advertised 8.75-year payback is roughly half the source arithmetic (~14-16 yr); the linear mean multiplier ignores the cubic power curve.
- **Evidence:** `energy/wind-turbine#EN-WIN-05`.
- **Files:** `diversified-enterprises.ts` (93, 104, 146-165), `weather.ts` (429-435).
- **Change:** Recalibrate the economics or the wind distribution, document the figure as a nameplate ceiling, and consider a cubic/Weibull resource curve.
- **Acceptance:** a fixed-seed season's mean wind and metered gross reconcile to the published revenue within a stated band, and a low-wind year cannot exceed the arithmetic ceiling.
- **Coordination:** owner decision required (catalog calibration).

### WP-I20 Feed-mill receiver as a first-class destination (P2)
- **Problem:** `feed_mill` has a receiving band but no market channel row, so it cannot be ranked or quoted by the matrix though `schedule_delivery` accepts it; `remainingReceivingBu` subtracts only farm bushels while the booking gate counts competitor occupancy, so the matrix advertises room the next booking refuses; receiving bands are bound at module load so the catalog argument is a false authority.
- **Evidence:** `logistics/feed-mill-receiver#FM-01`..`#FM-03`.
- **Files:** `logistics.ts#rankHaulDestinations` (443-537), `#getElevatorMatrix` (849-864), `#remainingReceivingBu` (154-169, 120-145), `markets.json`, `receiving.json` (26-30).
- **Change:** Add a `feed_mill` market channel (or union receiving-band keys into candidates with a neutral price); subtract competitor occupancy (clamped) or publish farm/net values; build the band map per call from the invocation catalog.
- **Acceptance:** `get_elevator_matrix dest=feed_mill` returns an offer with its 6,000 bu band and 24 km distance; a saturated day shows zero remaining and is excluded from ranking.

### WP-I21 Energy reconversion and weather fail-open (P2)
- **Problem:** After `retire_enterprise` clears sites the id allocator restarts at `ENERGY-<year>-1`, so a same-day reconversion reproduces the lifecycle key and is refused `ALREADY_CONVERTED`; `windSeasonMeanMs` returns the 6 m/s reference when no day resolves, settling at multiplier 1.0 instead of the 0.4 floor.
- **Evidence:** `energy/solar-array#EN-SOL-11`, `wind-turbine#EN-WIN-12`.
- **Files:** `diversified-enterprises.ts#diversifiedLifecycleKey` (448-450), `#nextDiversifiedAssetId` (486-499), replay guard (704-712), `#windSeasonMeanMs` (152-165).
- **Change:** Include a persisted installation ordinal/high-water mark in the lifecycle key; return 0 (or the fail-closed floor) when there are no readings.
- **Acceptance:** convert → retire → convert on the same day succeeds and posts once while a replay still refuses; no weather yields the floor.

## 5. Suggested session split

| Sub-session | Work packages | Rationale |
|---|---|---|
| A - P0 asset lifecycle | WP-I01, WP-I02, WP-I03 | Flower cooler + automation effects; P0 first |
| B - Infrastructure clocks | WP-I04, WP-I05, WP-I06, WP-I07 | `infrastructure-assets.ts` shared |
| Sub-session C - Schemas/automation plumbing | WP-I08, WP-I09, WP-I15, WP-I16 | Provider schema + advisory |
| D - Energy enterprises | WP-I10, WP-I11, WP-I17, WP-I18, WP-I19, WP-I21 | `diversified-enterprises.ts` contested - serialise |
| E - Infrastructure tool surfaces | WP-I12, WP-I13, WP-I14, WP-I20 | Low severity |

## 6. Coordination and deferral notes

- `infrastructure-assets.ts`, `automation-assets.ts`, `diversified-enterprises.ts` are shared with plans 02, 07 and 10. Check `LEDGER.json`/`CORE_BACKLOG.json` for in-progress claims and `git status` for modified files; if another session is editing the area, **defer to the back of your queue** (see `00-coordination-and-deferral-protocol.md`).
- `core_proposals/05` frames the backlog side; link it.
- Owner decisions: wind economics calibration; biogas flat-contract intent; staged conversion support; digestate as a manure product for setbacks; pasture-block scope; pro-rating vs full-year refusal at settlement.

## 7. Definition of done

- Each P0/P1 WP lands with targeted positive/negative tests and a re-read of one representative audit.
- Only targeted checks; never the full suite or check chain.
- Record closed finding ids per audit path in the progress note.
