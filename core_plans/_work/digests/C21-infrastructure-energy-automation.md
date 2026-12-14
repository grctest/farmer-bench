# Digest C21 - infrastructure-energy-automation
Scope: 25 audits (automation 9, energy 4, infrastructure 11, logistics 1). Severity totals: C2 H14 M71 L115 I0.
Audits digested: auto-feeder, auto-scraper, egg-collector, generator-auto-transfer, grain-dryer-controller, irrigation-controller, robotic-milker, security-camera, ventilation-controller, biogas-digester, power-export-meter, solar-array, wind-turbine, culvert, ditch, fence, field-entrance, flower-cooler, gate, generator, lane, pump, controlled-drainage-outlet, farm-security-controls, feed-mill-receiver

All audits are source-only (no runtime probe, no fixed-seed run); every claim below is source-verified unless a cluster says otherwise.

## Clusters
### K1. The flower cooler is priced twice and a sale strands its linked asset (C2 H1 L2; 5 findings across 1 audit)
- Root cause: One physical cooler carries two NAV marks - the structure's `fullResaleValueCents` (500,000c) and the linked infrastructure asset's registration basis (400,000c) both flow into the structures bucket - and `sell_structure` removes the structure but neither the linked asset nor its NAV, so the next build throws on the stale asset id.
- Modules/files: `infrastructure-assets.ts#buildFlowerCoolerStructure` (596-645), `#flowerCoolerSpoilageFactor` (1192-1196), `#postFlowerCoolerOperatingCost` (687-731); `infrastructure-service.ts:92`; `scoring.ts#collectRawSums` (818-830); `structures.ts#sell_structure` (173-337).
- Representative findings: `flower-cooler#FC-C1` - Building the cooler prices it twice, minting 500,000c of NAV; `flower-cooler#FC-C2` - Selling the structure strands the linked asset, retains NAV and crashes a rebuild; `flower-cooler#FC-H1` - A failed cooler asset does not accelerate spoilage.
- Fix sketch: Give the cooler one NAV carrier (zero the linked asset in `infrastructureAssetNavValueCents` or reduce the structure basis to the residual); delete the linked asset in the structure-removal path and re-apply derates; drive spoilage/operating cost from one service predicate.
- Acceptance: after an empty-cooler sale NAV equals cash + proceeds, no asset remains and a rebuild succeeds; a failed asset at structure condition 100 spoils faster than a healthy one; one cooler contributes one NAV mark.
- Priority: P0 - two Criticals: a score mint and a harness fault.

### K2. Wear-cycle service re-bills the annual fee, and the engine skips the 100% guard (M9 L9; 18 findings across 9 audits)
- Root cause: `serviceAutomationAsset` charges the full repair price on every ~100-night wear cycle while `chargeAutomationAnnualMaintenance` also posts the annual fee, so a working asset costs roughly 3.65x its advertised maintenance (up to ~837k/yr on an 180k asset). The tool now refuses a 100%-condition repair but the engine function does not.
- Modules/files: `automation-assets.ts#serviceAutomationAsset` (530-571), `#chargeAutomationAnnualMaintenance` (469-527); `automation-profiles.ts:68-78`; `operations.ts:758-764`.
- Representative findings: `auto-feeder#AF-M2` - Service re-bills the full annual maintenance per wear cycle; `robotic-milker#RM-M2`; `auto-feeder#AF-L7` - Engine-level service lacks the 100%-condition guard the tool has.
- Fix sketch: Pro-rate the repair to the condition restored, or fold one repair per crop year into the annual charge; move the 100% guard into `serviceAutomationAsset`.
- Acceptance: two repairs in one year cost less than 2x the annual fee while the annual charge posts once; a direct engine call at 100% refuses while a worn asset still repairs.
- Priority: P1 - the same defect in all nine automation audits; recurring cash drain with no counter-benefit.

### K3. Per-asset automation effects mis-apply the domain model they automate (H2 M6; 8 findings across 8 audits)
- Root cause: Each Night effect applies a flat or unguarded mutation instead of the state predicate it automates: the scraper deletes 40% of the herd manure pool with no destination or ledger entry, irrigation auto-activation reserves the automation id as a machine and is paused in the same tick, the feeder ignores feed-safety holds, the milker stamps dry/zero-head herds and always counts applied, the dryer plans every wet lot at the full Night capacity, the frost heater runs every Night regardless of frost, the camera deters at full share while unbound, and the egg collector creates a contaminated lot that no tool can lawfully dispose of.
- Modules/files: `automation-effects.ts#autoScraping` (339-366), `#autoFeed` (93-180), `#autoMilking` (297-336), `#autoGrainDrying` (589-797), `#autoVentilation` (369-400), `#autoEggCollection` (188-295); `automation.ts:652-682`; `scheduler/index.ts:1001-1035`; `farm-security.ts#theftDeterrenceFactor` (469-509).
- Representative findings: `auto-scraper#AS-H1` - The scraper destroys 40% of the herd manure pool with no destination or benefit; `irrigation-controller#IC-H1` - Auto-activated irrigation orders bind the automation asset as a machine and are paused in the same tick; `auto-feeder#AF-M5` - Automatic feeding bypasses feed-safety holds; `egg-collector#EG-M1` - A contaminated egg lot is quarantined but has no lawful cure.
- Fix sketch: Route the scraped share through `removeManureFromPool` plus a storage credit; bind the real pivot (or leave the order proposed); skip held/contaminated feed lots; scope milking to lactating herds and return the input state when nothing changed; carry one hour/bushel budget across dryer lots; gate the heater on the frost seam; require a serviced bound camera; stamp `eggContaminationPct` and name `dispose_contaminated_eggs` in the block.
- Acceptance: a held lot is untouched and a contaminated lot is disposable; a warm Night runs no heater and causes no wear; three lots never exceed one Night of dryer capacity; a failover battery path applies no water through a failed pump.
- Priority: P1 - two Highs with real economics (permanent manure loss, dead irrigation path) plus six Mediums.

### K4. The infrastructure risk clock ignores the inspection day and the draw omits the year (H4 L9; 13 findings across 9 audits)
- Root cause: `infrastructureOverdueDays` derives the origin year from `lastInspectedYearIndex` but never reads `lastInspectedDay`, so any late inspection leaves up to 365 phantom overdue days in the next year and saturates the seeded failure risk even for a condition-100 asset; the inspection RNG coordinate also omits `yearIndex` while the Night draw includes it.
- Modules/files: `infrastructure-service.ts#infrastructureOverdueDays` (103-115); `infrastructure-assets.ts:920-926`, `:3236-3246`; `tests/unit/asset-fixes-infrastructure.test.ts:150-186` (F-05).
- Representative findings: `gate#H-01` - Overdue days add a full year after any prior-year inspection; `culvert#INF-01`; `pump#H-01`; `flower-cooler#H-01`.
- Fix sketch: Compute the next due ordinal from the last inspection ordinal (roll `dueDay` forward by 365) and return `max(0, current - due)`; add `yearIndex` to the inspection phase coordinate.
- Acceptance: inspected day 200, next year day 10 -> overdue 0; never inspected -> grows exactly 365/year; same day in two years draws differently for different risk states.
- Priority: P1 - one arithmetic fix across nine audits; rated High in four audits and Low in five (same defect, inconsistent severity).

### K5. Storm damage is stamped by catalog event id, the notice understates the write-down, and a NAV test contradicts the formula (H4 L5; 9 findings across 4 audits)
- Root cause: `applyStructureWeatherDamage` dedupes on the catalog definition id (not the event occurrence id) and never clears the stamp, so each event family damages an asset once per run even after repair; the notice sums structure write-down cents while also counting asset ids; the committed NAV test expects a failed asset to mark at 0 although the source formula yields 99,000c.
- Modules/files: `infrastructure-assets.ts#applyStructureWeatherDamage` (1349-1354, 1381, 1410, 1429-1442); `events.ts:1192-1198`; `state/record-state.ts:127-139`; `scoring-nav-helpers.ts:35-48`; `tests/unit/asset-fixes-infrastructure.test.ts` (F-03).
- Representative findings: `gate#H-02` - Storm damage stamps the catalog event id, so a gate takes each event family once per run; `pump#H-02`; `gate#L-02` - Storm notice write-down excludes infrastructure-asset cents; `gate#L-03` - Committed NAV test expects a failed asset to mark at 0.
- Fix sketch: Stamp `event.id` (occurrence) or clear the stamp on repair/construct; include asset cents or publish `assetWriteDownCents`; reconcile the test with the formula.
- Acceptance: two hail occurrences both damage and replaying one is a no-op; the notice write-down equals the NAV delta; the failed-asset mark matches the documented formula.
- Priority: P1 - the multi-year storm consequence is dead after one hit.

### K6. Farm security controls: a dead patrol bonus and a weekly standing exploit (H2 M1 L1; 4 findings across 1 audit)
- Root cause: `theftNight` calls `theftDeterrenceFactor` without a site, so the patrol `x0.9` bonus can never reach realized loss; an investigated alarm re-pays its +2 standing every 7-day notice window because alarms are retained until the 12-record cap; expired controls are never pruned but still occupy that cap; persisted site ids are unvalidated.
- Modules/files: `farm-security.ts#theftDeterrenceFactor` (493-500), `:214-216`, `:322-333`, `:478-489`; `finance/transfers-night.ts:210-212`; `community.ts:1160-1213,1374-1385`; `invariants-extra.ts:1719-1756`.
- Representative findings: `farm-security-controls#S-H1` - The patrol bonus can never reach realized theft loss; `farm-security-controls#S-H2` - One investigated alarm pays standing every seven days indefinitely; `farm-security-controls#S-M1` - Expired controls permanently occupy the 12-record cap.
- Fix sketch: Resolve the patrolled site (or the latest patrol) in the Night call; stamp the alarm's standing effect once; prune expired controls before the cap check; validate sites through a pure helper in the invariant.
- Acceptance: one fresh patrol lowers the next theft loss by 10% and an expired one does not; investigating one alarm moves standing exactly once; a 13th install succeeds after expiry.
- Priority: P1 - repeatable standing exploit plus a paid-for dead capability.

### K7. Infrastructure failure consequences are over- or under-applied (H1 L6; 7 findings across 6 audits)
- Root cause: Consequences are applied by kind-blind or missing predicates: pasture refuses for any failed asset (a failed grain bin blocks grazing) while a bound irrigation order still delivers water after the pump fails even though the Night notice claims it was blocked; the fence rule is published as field-work blocking although source only blocks pasture and raises theft.
- Modules/files: `housing.ts#validatePastureAssignment` (588-603); `infrastructure-assets.ts#failedInfrastructureKinds` (1236-1247), `#applyPumpDependentOrderExposure` (2844-2882); `water-rights.ts#applyIrrigateCompletion` (1670-1830); `lat.md/land-water.md`.
- Representative findings: `pump#H-03` - Night pump exposure is notice-only; a bound irrigation order still delivers water; `culvert#INF-03` - Pasture assignment is blocked by any failed asset kind; `fence#INF-04` - Field-work blocking rule differs from the generic entity contract.
- Fix sketch: Gate `applyIrrigateCompletion` on the pump/well predicate (or pause the bound order when the pump fails); filter the pasture gate to fence/gate/access kinds; correct the published fence rule.
- Acceptance: a bound order applies no water after the pump fails while a healthy pump settles unchanged; a failed grain bin allows pasture and a failed fence refuses it with the repair tool.
- Priority: P1 - the notice claims a block that does not happen.

### K8. Provider schemas are derived from descriptions and hide keys the handlers require (M20; 20 findings across 9 audits)
- Root cause: `fallbackInputSchema` keeps only argument words that appear in the tool description, so `linkedId` (buy_automation) and `assetId` (set_automation) are invisible even though handlers read them and the broad validation schema accepts them; `report_grid_outage` reads `cause`/`extend` and advertises `extend=true` although the closed key set rejects them and the provider filter drops `days`; two assets share the `security` rule kind, so an unbound rule resolves to neither and the only disambiguator is the hidden `assetId`.
- Modules/files: `tools/registry.ts#mutationToolArgKeys` (347-368), `#fallbackInputSchema` (390-420), `#validationSchemaFor` (242-261); `operations.ts#buy_automation` (673-715), `#set_automation` (387-522), `#report_grid_outage` (834-872); `automation-profiles.ts:159,170`; `automation-assets.ts#assetForRule` (372-396).
- Representative findings: `auto-feeder#AF-M3` - Provider schemas hide handler arguments for automation tools; `auto-feeder#AF-M4` - report_grid_outage advertises and reads arguments the boundary rejects; `generator-auto-transfer#GN-M1` - Shared security rule kind plus hidden assetId; `security-camera#SC-M1`.
- Fix sketch: Name the keys in the descriptions or hand-write the `inputSchema`s; declare `cause`/`extend` (and surface `days`) or delete the dead reads and the advertised sentence; give the two security assets distinct rule kinds and have the advisory name `assetId`.
- Acceptance: `exportToolSchemas()` contains `linkedId` for buy_automation and `assetId` for set_automation; `{days:2}` then `{extend:true, days:5}` keeps the cause and the larger count while `{days:0}` is refused; with both security assets an `assetId`-bound rule executes the named one.
- Priority: P1 - hides the only disambiguation for three shared rule kinds; mostly a schema/description fix.

### K9. Labour credit and upkeep ignore asset condition and rule binding (M9; 9 findings across 9 audits)
- Root cause: `automationLabourHoursForState` reduces over every installed asset with no `conditionPct` or enabled-rule filter, `chargeAutomationLabourNight` posts the still-required hours every Night, and `overheadReserveHoursForState` subtracts the net saving - so a worn or unbound asset both frees reserve and costs upkeep (the camera is credit-only because its required hours are 0).
- Modules/files: `automation-assets.ts#automationLabourHoursForState` (431-459); `automation.ts#chargeAutomationLabourNight` (231-274); `scheduler/capacity.ts#overheadReserveHoursForState` (533-565).
- Representative findings: `auto-feeder#AF-M1` - Labour saving credited and labour upkeep charged for worn or unbound assets; `robotic-milker#RM-M3`; `security-camera#SC-M3`.
- Fix sketch: Compute both credit and charge from assets with `conditionPct > 0` that are in `boundAssetIdsForRules(state)` (optionally scale by condition).
- Acceptance: worn/unbound -> `netHoursSavedPerDay: 0`, no `AUTOMATION_LABOUR_UPKEEP` posting, reserve unchanged; a serviced bound asset keeps today's numbers.
- Priority: P2 - mis-credited reserve, bounded by the labour pool.

### K10. Energy conversions accept occupied fields and staged conversion kills the rest of the field (M4; 4 findings across 2 audits)
- Root cause: `convertFieldToEnergy` refuses only `cropStand`/`energyUse`, so a field with a perennial block, conservation easement, fish pond, pasture lease, intercrop or protected structure converts while both enterprises keep their records and NAV; the land-enterprise and pasture paths still accept an energy field afterwards; a partial-acre conversion writes whole-field `energyUse`, so every remaining acre stops cropping and the result only says `staged: true`.
- Modules/files: `diversified-enterprises.ts#convertFieldToEnergy` (651-660, 741-749, 789); `land-enterprises.ts#enrollLandEnterprise` (760); `agronomy.ts:1302`.
- Representative findings: `solar-array#EN-SOL-01` - Conversion accepts already-occupied fields; `solar-array#EN-SOL-02` - A staged conversion blocks the whole field; `wind-turbine#EN-WIN-01`; `wind-turbine#EN-WIN-02`.
- Fix sketch: Refuse `FIELD_OCCUPIED` per seam with a reason and enabling tool; add `energyUse === undefined` to the land-enterprise filter and pasture assignment; refuse partial conversion until partial land use is modelled (or persist `energyUse.acres` and skip only that share).
- Acceptance: an occupied field refuses and leaves ledger/cash/structures/fields identical; a 1-acre conversion on 40 acres leaves 39 acres plantable, or a staged request posts nothing and the field stays fully croppable.
- Priority: P2 - double-use and NAV-honesty defect, not a mint.

### K11. Annual energy settlement ignores ownership time and the export receivable has no cash-out prompt (M5 L1; 6 findings across 4 audits)
- Root cause: Contract settlement always sums the full weather year and floor regardless of `installedDay`, has no Night caller and no deadline notice, and a skipped year is silently forfeited (the next settlement keys only the current year); export kWh is a standing receivable cashed only by a second explicit tool call, with no alert while the meter is positive.
- Modules/files: `diversified-enterprises.ts#settleEnergyContracts` (883-889, 915-919); `diversification.ts:270-273`; `power-system.ts#settlePowerExport`; `observe-views.ts:1346-1357`; `operations.ts:921`.
- Representative findings: `solar-array#EN-SOL-03` - Settlement is not tied to ownership time and has no deadline alert; `solar-array#EN-SOL-04` - The export meter is a standing receivable with no settlement prompt; `power-export-meter#EN-PE-02`; `biogas-digester#EN-BG-05`.
- Fix sketch: Derive the summation window and floor from days owned (or refuse until a full year elapsed); add a year-end notice naming the settlement tool; raise a notice when `exportMeterKwh > 0` (optionally auto-settle the last grid-up Night under the existing once key).
- Acceptance: a day-200 site settles 166 days with a prorated floor and a year-end notice appears; a positive meter produces a notice with the enabling tool, cleared by settlement.
- Priority: P2 - economically exploitable full-year payment for one day of ownership; needs an owner decision on pro-rating vs refusal.

### K12. Persisted service factors and drainage-outlet state are not consumed or validated (M4 L7; 11 findings across 9 audits)
- Root cause: `applyInfrastructureServiceDerates` persists `field.infrastructureServiceFactor` that nothing reads (only drainage's `assetServiceFactor` is consumed); the controlled-drainage retention ramp reaches soil water and status but the effective coefficient always sees age 0, so it applies 0.35 where status shows 0.60; `setDrainageBlocked` validates but persists nothing, and outlet mode/blocked/day/service fields are outside the drainage invariant.
- Modules/files: `infrastructure-service.ts#applyInfrastructureServiceDerates` (265-290); `tile-drainage.ts#outletControlFactor` (8-18), `:170-177`; `water-operations.ts#controlledDrainageRetention` (763-777), `#setDrainageBlocked` (738-761); `invariants-extra.ts:2068-2130`.
- Representative findings: `gate#M-02` - Persisted general field service derate has no reader; `culvert#INF-02`; `controlled-drainage-outlet#CD-M1` - The retention ramp reaches soil water and status but not the effective drainage coefficient; `controlled-drainage-outlet#CD-L1`.
- Fix sketch: Consume the general factor in a real service gate or stop persisting it; resolve retention once with the clock and thread it into `effectiveDrainageCoefficientMmPerDay`; make `setDrainageBlocked` perform the write; add the four outlet bounds to the invariant loop.
- Acceptance: after 30 controlled days status and the coefficient both read 0.60; a direct engine call persists `outletBlocked`; invalid outlet records fail validation.
- Priority: P2 - hidden state and a partially dead ramp; the drainage-specific factor already works.

### K13. Infrastructure tool surfaces drift from their handlers (M3 L5; 8 findings across 3 audits)
- Root cause: Registration enforces neither the 100-asset cap nor field existence (the invariant throws on the next Night as a harness error), the registration description promises caller control of condition/due day/repair cost that the handler discards, the refuel deadline names the machine `refuel` instead of `refuel_generator`, and the generator asset-watch row reports no affected service and points at the structure readout.
- Modules/files: `tools/registry/infrastructure.ts:140-228`; `infrastructure-assets.ts:282,733-774,3076-3078`; `observe-alerts.ts:878-886`; `observe-views.ts:1947-2051`; `machinery-logistics.ts:831`.
- Representative findings: `gate#M-01` - Registration enforces neither the 100-asset cap nor a real field id; `generator#L-04` - The generator_refuel deadline names refuel instead of refuel_generator; `generator#L-05` - The generator asset-watch row claims no affected service.
- Fix sketch: Refuse both cases at the boundary before posting; reword the description; name `refuel_generator`; add a power affect and point the healthy row at `get_power_status`.
- Acceptance: the 101st registration is rejected with no cash movement and a typo'd field id is refused; the deadline clears only after refuelling the generator; a failed generator row shows a power affect and the repair tool.
- Priority: P2 - friction and a possible harness fault, cheap fixes.

### K14. A completed construct order does not restore the asset (M3; 3 findings across 3 audits)
- Root cause: `construct_infrastructure` is stamped at order creation but `applyFieldOperationCompletion` returns unchanged for that kind; only `repair_infrastructure_asset` with the completed order id applies the +10, so the order's fuel/wear/labour are spent with no asset change and no notice.
- Modules/files: `registry-work-orders.ts:403-433`; `crop-operations.ts:1592-1596`; `tools/registry/infrastructure.ts:289-349`.
- Representative findings: `gate#M-03` - A completed construct order does not restore the asset without a second tool call; `pump#M-03`.
- Fix sketch: Apply `applyInfrastructureConstruction` from the completion path, or emit a completion notice naming the order id and the repair tool.
- Acceptance: one completed order gives exactly +10 with no second call; a failed/cancelled/replayed order gives nothing.
- Priority: P2 - material agent friction, no mint.

### K15. Automation lifecycle leaves stale or wrong references (L18; 18 findings across 9 audits)
- Root cause: The notice-code map at `observe-alerts.ts:3811` still points a worn-out asset at `buy_automation` (which refuses a duplicate) while the condition alert itself correctly names `service_automation`; `sell_automation` removes the asset but leaves its bound rule enabled, so the advisory repeats.
- Modules/files: `observe-alerts.ts:3811`; `automation-assets.ts:573-640`, `:814,823`.
- Representative findings: `auto-feeder#AF-L4` - AUTOMATION_ASSET_WORN_OUT notice mapping points at buy_automation, which refuses a duplicate; `auto-feeder#AF-L6` - Selling leaves a bound rule pointing at the removed asset.
- Fix sketch: Map the notice to `service_automation`; cancel/disable bound rules on sale or emit a `set_automation` notice.
- Acceptance: the worn notice resolves to service; no repeated advisory after a sale while unrelated rules stay.
- Priority: P2 - low severity in all nine audits, one-line fixes.

### K16. Automation advisory, status and no-op notes are incomplete or misdirect (L29; 29 findings across 9 audits)
- Root cause: The advisory has no `enablingTool` and conflates buy, service and herd mismatch (it can suggest an `assetId` binding the schema does not expose); `get_automation_status` omits the last Night execution; several no-op notes name no tool or stay silent (zero-head feed, no confined herd, no layer, no pivot, fuel/cash shortfall); unlinked assets apply farm-wide with no scope shown; a few effect details are unreported (no replay marker for the feed draw, provisional dryer fallback, camera loss share saturating at one, generator fuel from capacity not load, collect gate vs Night predicate).
- Modules/files: `automation.ts:702-710`; `operations.ts:779-829,929-930`; `automation-effects.ts:81-90,108-109,145-155,388-390,424-434,684-703`; `automation-assets.ts:333-340`; `power-system.ts:334-356`; `registry-livestock.ts:1285`.
- Representative findings: `auto-feeder#AF-L1` - Advisory notice has no enablingTool and conflates buy with service; `auto-feeder#AF-L2` - get_automation_status omits the last Night execution; `ventilation-controller#VC-L2` - No note when no confined herd needs health; `robotic-milker#RM-L1` - Unlinked milker stamps every dairy herd and no tool explains the scope.
- Fix sketch: Attach tool hints to every advisory/no-op note, publish `lastAutomationNight`, show link scope (or require `linkedId`), align the collect and Night predicates, and report the effect details.
- Acceptance: every advisory and no-op names a valid tool; status shows the last Night and its wear delta; a linked asset stays scoped.
- Priority: P2 - observability/friction only.

### K17. navDeltaCents folds a year of revenue into an asset delta (M1 L2; 3 findings across 3 audits)
- Root cause: `energyNavDeltaCentsPerAcre` (and `digesterNavDeltaCents`) return `resale + annualRevenue - capital - decommission`, while `computeNav` actually moves by `resale - capital - liability`; the two enterprises even use different formulas, so the published status numbers are not comparable and overstate the asset.
- Modules/files: `diversified-enterprises.ts#energyNavDeltaCentsPerAcre` (384-400), `#digesterNavDeltaCents` (1035-1042).
- Representative findings: `biogas-digester#EN-BG-02` - Advertised NAV delta disagrees with NAV; `solar-array#EN-SOL-05`; `wind-turbine#EN-WIN-06`.
- Fix sketch: Publish the measured `computeNav` difference (or rename to `seasonMarginCents`) and keep revenue in a separate labelled field, with one method for both enterprises.
- Acceptance: `navDeltaCents` equals `computeNav(after) - computeNav(before)` for energy and digester.
- Priority: P2 - misleading quote, no state error.

### K18. Energy NAV omits the export receivable and mislabels the capacity factor (M1 L2; 3 findings across 3 audits)
- Root cause: `exportMeterKwh x tariff` is guaranteed cash once the grid is up but no NAV bucket prices the meter or credit history; generation derates by condition while NAV prices the resale basis, yet status publishes `conditionFactor` beside NAV fields as if it priced the asset.
- Modules/files: `scoring.ts#computeNav`/`#computeDetailedNav`, `:603-611`, `:1225-1236`; `power-system.ts:28-53,596-616`; `diversified-enterprises.ts#energyCapacityFactor` (123-126).
- Representative findings: `power-export-meter#EN-PE-01` - The export receivable is not priced into NAV; `solar-array#EN-SOL-06`; `wind-turbine#EN-WIN-07`.
- Fix sketch: Add a signed export-receivable sub-bucket to both bases (or force settlement before terminal scoring); label `generationConditionFactor` vs `navConditionBasis: 'resale'`.
- Acceptance: a 10,000 kWh meter scores 80,000c higher and settling moves value with no net change; no second condition write-down on the structure.
- Priority: P2 - understatement of a real asset and a misleading label.

### K19. Energy status and authority surfaces publish dead, nominal or contradictory values (L13; 13 findings across 4 audits)
- Root cause: Several surfaces are nominal or dead: the `energyExport` slice gates on `digesterNavDeltaCents() > 0` which is exactly 0; the `site` argument is admitted but never read or echoed; the clear-sky constant is copy-pasted and `catalogPowerPrices` has no production caller so the tariff is always the two defaults; refusal/status metadata is incomplete (20-site cap names no enabling tool, `ALREADY_SETTLED` gives no next-year hint, only the first site's condition factor is reported, the solar total is stamped on wind sites, `NO_POWER_EXPORT` does not say the meter is empty, the quote is shown as payable while the grid is down, and the alias is advertised over the canonical tool).
- Modules/files: `observe-views.ts:1346-1357`; `input-schema-fallbacks.ts:98`; `diversified-enterprises.ts:804`; `weather.ts:354`; `power-system.ts:68-86,695-704`; `diversification.ts:133-144,476-504`; `operations.ts:919-931`.
- Representative findings: `biogas-digester#EN-BG-06` - Digester-only farms never get the energy export slice; `solar-array#EN-SOL-08` - site alias is admitted but never read; `power-export-meter#EN-PE-03` - Quote is published as payable while the grid is down; `wind-turbine#EN-WIN-11` - Rejection guidance and status fields incomplete.
- Fix sketch: Gate the slice on the digester record's presence; read/echo `site`; export one clear-sky constant; thread a catalog into `catalogPowerPrices` or document the defaults; add the missing `reason`/`enablingTool`/next-step/settleable fields and the canonical tool name.
- Acceptance: a digester-only farm gets the slice; a call with only `site` is rejected; a catalog price changes the posted credit; each refusal carries the next step.
- Priority: P2 - drift and friction across four audits.

### K20. Reconversion collides with retired once keys, and missing weather fails wind open (L2; 2 findings across 2 audits)
- Root cause: After `retire_enterprise` clears all sites the id allocator restarts at `ENERGY-<year>-1`, so a same-day reconversion with the same acreage reproduces the lifecycle key and the retired asset's once keys refuse it as `ALREADY_CONVERTED`; `windSeasonMeanMs` returns the 6 m/s reference when no day resolves, settling at multiplier 1.0 instead of the 0.4 floor.
- Modules/files: `diversified-enterprises.ts#diversifiedLifecycleKey` (448-450), `#nextDiversifiedAssetId` (486-499), replay guard (704-712), `#windSeasonMeanMs` (152-165).
- Representative findings: `solar-array#EN-SOL-11` - Reconversion after divestiture can be refused by stale once keys; `wind-turbine#EN-WIN-12` - Missing weather defaults to the reference multiplier; reconversion blocked.
- Fix sketch: Include a persisted installation ordinal/high-water mark in the lifecycle key; return 0 (or the fail-closed floor) when there are no readings.
- Acceptance: convert -> retire -> convert on the same day succeeds and posts once while a replay still refuses; no weather yields the floor.
- Priority: P2 - rare path but a blocked legitimate action and a fail-open price.

### K21. Biogas enterprise seams: flat contract, ungated digestate, double-expensed ledger, stale capacity (M2 L2; 4 findings across 1 audit)
- Root cause: The 100-head gate runs only at build while settlement pays the flat 1,000,000c contract from the record regardless of live head (digestate floors at 1 kg), so selling the herd leaves the payment intact; digestate is applied through `applyNutrients` with no manure setback/winter assessment, window or violation record unlike finished compost; the revenue report overwrites the engine net cash with the gross constant and digestate value is debited to fertilizer at production and again at application; structure capacity is a build-time head count.
- Modules/files: `diversified-enterprises.ts#buildDigester` (1082-1094), `#settleBiogasRevenue` (1234-1255), `#applyDigestate` (1513-1622), `#digesterNavDeltaCents`; `manure-storage.ts#applyFinishedCompost` (984-1064); `diversification.ts:356-378,531`.
- Representative findings: `biogas-digester#EN-BG-01` - Flat payment survives feedstock loss; `biogas-digester#EN-BG-03` - Digestate bypasses manure setback/winter gates; `biogas-digester#EN-BG-04`; `biogas-digester#EN-BG-07`.
- Fix sketch: Gate settlement on live head (or document the flat contract and add a maintenance/permit obligation); route digestate through the shared manure gates; report the true net cash and expense fertilizer once; report nameplate and live head distinctly.
- Acceptance: a 0-head settlement refuses or pays only the documented floor; a winter in-setback application applies reduced nutrients and records one violation; reported net cash equals the ledger delta.
- Priority: P1 - a permanent 1M/year payment with no resource behind it is the strongest economic exploit in the energy family; needs an owner decision on contract intent.

### K22. Published wind economics exceed the metered physics (M1; 1 finding across 1 audit)
- Root cause: `ENERGY_ECONOMICS.wind` (160,000c/acre at 8c/kWh) implies ~18,400 kWh and multiplier ~1.0 at a 6 m/s mean, but the daily weather draw averages ~3.5-4 m/s (multiplier ~0.58-0.67, ~88-98k/acre), so the advertised 8.75-year payback is roughly half the source arithmetic (~14-16 yr); the linear mean multiplier also ignores the cubic power curve.
- Modules/files: `diversified-enterprises.ts:93,104,146-149,152-165`; `weather.ts:429-435`.
- Representative findings: `wind-turbine#EN-WIN-05` - Published wind economics exceed the metered physics.
- Fix sketch: Recalibrate the economics or the wind distribution, document the figure as a nameplate ceiling, and consider a cubic/Weibull resource curve.
- Acceptance: a fixed-seed season's mean wind and metered gross reconcile to the published revenue within a stated band, and a low-wind year cannot exceed the arithmetic ceiling.
- Priority: P1 - an owner decision on catalog calibration; every wind investment is otherwise overpriced.

### K23. The feed-mill receiver is not a first-class matrix destination and its remaining capacity ignores rivals (M2 L2; 4 findings across 1 audit)
- Root cause: `feed_mill` has a receiving band but no market channel row, so `rankHaulDestinations`/`getElevatorMatrix` can neither rank nor quote it even though `schedule_delivery` accepts it; `remainingReceivingBu` subtracts only farm bushels while the booking gate also counts competitor occupancy, so the matrix advertises room the next booking refuses as `SLOT_FULL`; receiving bands are bound at module load so the catalog argument is a false authority; the feed-mill economics are unproven.
- Modules/files: `logistics.ts#rankHaulDestinations` (443-537), `#getElevatorMatrix` (849-864), `#remainingReceivingBu` (154-169), `:3,120-145`; `markets.json`; `receiving.json:26-30`.
- Representative findings: `feed-mill-receiver#FM-01` - feed_mill cannot be ranked or quoted by the matrix; `feed-mill-receiver#FM-02` - Remaining capacity omits competitor occupancy; `feed-mill-receiver#FM-03` - Receiving bands are bound to a module-level import.
- Fix sketch: Add a `feed_mill` market channel (or union receiving-band keys into the candidates with a neutral price); subtract `competitorQueueBuForDay` (clamped) in `remainingReceivingBu` or publish farm/net values; build the band map per call from the invocation catalog; run a fixed-seed hauling benchmark.
- Acceptance: `get_elevator_matrix dest=feed_mill` returns an offer with its 6,000 bu band and 24 km distance; a saturated day shows zero remaining and excludes it from ranking.
- Priority: P2 - dead discovery surface and an inconsistent capacity readout; FM-04 is needs-runtime.

## Cross-cutting root causes
- `automation-assets.ts` asset lifecycle (wear, service pricing, condition/binding filters) - K2, K9, K15, K16; present in all nine automation audits.
- Description-derived provider schemas (`fallbackInputSchema` + `mutationToolArgKeys`) - K8 and K13; the same mechanism is the top cluster in C10 and appears in C22.
- `infrastructureOverdueDays` and the asset risk draw - K4, nine audits; also feeds status readouts and Night failure rolls.
- `applyStructureWeatherDamage` event-id stamping - K5, four audits (gate, generator, pump, flower-cooler).
- Persisted state with no reader (service factor, automation credit, nominal catalog authority) - K12, K16, K19; recurring shape across automation and infrastructure.
- Year-stamped once keys and year-blind settlement windows - K11, K20, K21.
- Notice-code map `observe-alerts.ts:3811` - K15, nine audits.
- No committed fixed-seed benchmark for economics - K22, K23, and the energy family generally (FM-04 is marked needs-runtime).

## Backlog overlap hints
- Automation asset lifecycle - likely overlaps CORE_BACKLOG modules: automation (30 clusters in the backlog domain), infrastructure-assets, observe.
- Power/export/settlement - likely overlaps CORE_BACKLOG modules: energy (15), markets, scoring.
- Infrastructure assets and service factors - likely overlaps CORE_BACKLOG modules: infra (43), infrastructure (5), water (29).
- Security controls/standing - likely overlaps CORE_BACKLOG modules: infra, community.
- Feed-mill receiving - likely overlaps CORE_BACKLOG modules: logistics (3), markets.

## Context notes
- Richest audits: wind-turbine (12 findings), solar-array (11), pump and generator (10 each), gate (9), flower-cooler (8, including the only two Criticals in this chunk).
- Severity inconsistency: the same overdue-clock defect is High in flower-cooler/gate/generator/pump but Low in culvert/ditch/fence/field-entrance/lane; the notice-map and engine-guard defects are Low everywhere. They are treated as one defect (K4) at the higher severity.
- Stale claims marked resolved: automation resale (A-F3), `get_power_status` schema (A-F1), generator transfer-switch wear (G-F1), irrigation tuning reachability (I-F1), milker rule authority (RM-01); auto-feeder AF-03/AF-04 are not reproducible and the feed-value double count is resolved. Each audit refutes the "test-only callers" suspicion.
- Confirmed limitations / partials: milker RM-02 is a documented stamp-only limitation, not an overclaim; camera C-F1 is only partially resolved (SC-M6: unbound cameras never wear).
- Audit inconsistencies: gate#L-03 and pump#L-03 flag the committed NAV test (F-03) as contradicting source arithmetic; flower-cooler carries infrastructure-wide findings (H-01/H-02) that the per-asset audits rate lower or omit; fence#INF-04 is a documentation mismatch, not a code bug.
- Owner decisions needed: wind economics calibration (WIN-05), biogas flat-contract intent (BG-01), whether staged conversion is supported (SOL-02/WIN-02), whether digestate counts as a manure product for setbacks (BG-03), pasture-block scope (INF-03), and whether pro-rating or a full-year refusal is chosen for settlement (SOL-03/WIN-03).
- Runtime status: every audit here is source-only; no finding was re-probed. FM-04 (feed-mill economics) is explicitly needs-runtime, and the wind revenue calibration is arithmetic from source, not a measured season.
