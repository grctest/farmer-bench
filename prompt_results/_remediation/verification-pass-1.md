# Verification pass 1 — source-grounded triage of ambiguous inventory findings

Method: every NEEDS-VERIFICATION and ALREADY-FIXED entry in the three inventories was re-read against current `/workspace/farmer-bench/src/farmbench` (full function bodies where cited). Additionally the 15 highest-severity CONFIRMED-OPEN entries were spot-checked for stale citations. No source file was edited. Line numbers are current-source line numbers; where they differ from the inventory, the inventory is stale.

## Confirmed open (actionable)

### NEEDS-VERIFICATION entries that resolve to real gaps

- **EC2-012** — VERDICT: partly fixed, residual open. Evidence: `engine/crop-zones.ts#harvestZone:904-1086` now has `cutNumber` (:908), derives it from `flowerCycle.cutsThisYear + 1` (:964-965), mints `L-${fieldId}-${zoneId}-${cropId}-cut${cutNumber}` (:1049) and calls `appendZoneHistory` (:1086). Residual: `engine/zone-fanout.ts#planHarvestFanout:202` has no cross-zone four-cut parity check. ACTION: enforce four-cut parity across zones in `planHarvestFanout`/`advanceAllZones`, or document the per-zone cap as sole authority.
- **EC2-014** — VERDICT: open. Evidence: `engine/crop-zones.ts#ZONE_GDD_TARGETS:132-148` and `#ZONE_GDD_BASE_C:151-167` contain no `cut_flowers`/`sunflower_flowers` rows; `plantZone`/`harvestZone`/`advanceAllZones` fall back to `?? 1200`/`?? 10` at :485-486 and :862. ACTION: add flower GDD target/base rows sourced from the catalog and remove the silent fallback for flower crops.
- **EC2-033** — VERDICT: open. Evidence: `tools/registry/market-channels.ts:611-630` gates moisture but deliberately bypasses it for ornamental bunches (`ornamentalGate && expectedUnit === 'bunch'`); `flowerCoolingGate` is called only at `engine/crop-completion.ts:1295` and `tools/registry/storage.ts:1073`, never in the sale path. ACTION: require a serviceable owned cooler in the `cut_flowers`/`sunflower_flowers` grade/sale gate with a named enabling tool.
- **EC2-035** — VERDICT: open. Evidence: `engine/crop-quality.ts:1072-1093` derives `holdingMode` from linked-cooler condition but passes stamped `quality.holdingTempC`/`holdingRhPct` into `advanceFlowerQuality` (:1090-1093); `failedStorageSpoilageFactor` is consumed on the sale side only (`engine/market-system.ts:388`). ACTION: pass live linked-cooler condition/setpoints into `advanceFlowerQuality` at Night.
- **EC2-042** — VERDICT: open (partially fixed). Evidence: `tools/registry/infrastructure.ts#get_drainage_status:894` now publishes `outletBlocked`, but :900-907 still hardcodes `slopePct: 2` and omits `outletBlocked` from `stormTileBlowoutProbability`, unlike the live Night roll at `engine/agronomy-field-weather.ts:79-92`. ACTION: pass `slopePctForField(field)` and `outletBlocked` into the published probability.
- **EC2-044** — VERDICT: open. Evidence: `engine/manure-storage.ts#turnCompost:839-882` only accumulates `labourHours` and returns `costCents: 0`; `tools/registry/manure-storage.ts:160-190` pile/turn actions have no owner-hour gate or labour debit (contrast `tools/registry/perennial-blocks.ts#chargePerennialHours:67`). Cure stamps hours at `engine/manure-storage.ts:592-594` but posts no ledger cost. ACTION: gate pile/turn on owner hours, debit `labour`, and post recorded hours as a cost at cure.
- **EC2-059** — VERDICT: open. Evidence: `engine/perennial-blocks.ts#harvestBlock:463-544` tags lots `provisional` (:514, :522-525) but `valueCents` (:510) uses the full 14,000 lb × 110c band; `sellPerennialFruitLot` (:590-640) only forwards the tag. ACTION: apply an explicit provisional discount/calibration gate in `harvestBlock` and expose it in `sellPerennialFruitLot`.
- **EC2-070** — VERDICT: open. Evidence: `catalog/data/products/feed.json` has no copper mg/kg or species-scope field on `mineral-mix`/`sheep-mineral` (only a prose note); authority is the engine constant `COPPER_MG_PER_KG_CATTLE_MINERAL = 160` at `engine/livestock-nutrition.ts:63`, read at :540. ACTION: add validated copper/species fields to both feed rows and have `assessCopperPoisoning` read the catalog value.
- **EC2-072** — VERDICT: open. Evidence: `engine/livestock-ration.ts#evaluateRation:240-253`: `effective` falls back to `fed` when `mixedComponents` is absent, then `effective.has('tmr-ration')` returns `complete: true, outputMultiplier: 1`. ACTION: require a persisted component list for TMR lots, or treat label-only TMR as a substitute (0.75).
- **EC2-073** — VERDICT: open (doc-only alternative). Evidence: `engine/dairy-operations.ts#deriveMilkComponents:603+` accepts only `daysInMilk`, `scc`, `mastitisCases`; ration completeness reaches milk *volume* via `engine/livestock-tick-helpers.ts:534-539`, not fat/protein. ACTION: thread ration completeness into `deriveMilkComponents`, or DOC-ONLY state that ration affects volume only.
- **EC2-074** — VERDICT: open. Evidence: `tools/registry/info-economy.ts:464` checks `(info.subscriptionRecords ?? []).length + 1 > MAX_SUBSCRIPTIONS` (12, :99); `engine/info-subscriptions.ts#activeSubscriptions:123` filters expired records only at read time; no pruning action. ACTION: prune expired records at purchase or count only active records against the cap.
- **EC2-076** — VERDICT: open. Evidence: `tools/registry/logistics.ts#rankHaulDestinations:437-520` filters channels only by crop/premium eligibility; `remainingReceivingBu` (:148) is not consulted and no `slotFull` flag is emitted. ACTION: filter channels where `remainingReceivingBu < quantityBu` or expose `slotFull` on each offer, keeping `SLOT_FULL` as backstop.

### 15 highest-severity CONFIRMED-OPEN spot-checks (citations still accurate unless noted)

- **EC-025 [Critical]** — open. `catalog/data/crops/winter_wheat.json:57` `year_offset: 1`; `tools/registry-work-order-harvest.ts:182-204` compares `absoluteDay` to `365 + startDay` and now emits `requiredHorizonDays`. Inventory line range 174-189 is slightly stale. ACTION: require a 730-day horizon or set `year_offset: 0`.
- **EC-003 [High]** — open. `engine/timing-curves.ts:1012`, alias at :1037, explicit "no hard no-sale gate" comment at :1041, `contractSettlementMode` :1048-1053 returns `spot_fallback`. ACTION: fail-closed `NO_CONTRACT` sale gate or declare priced-fallback semantics.
- **EC-004 [High]** — open. `engine/crop-operations.ts:1786-1803` credits `other_income` on `bale_straw`; `engine/crop-completion-harvest.ts:314` mints the inventory-only `straw-bedding` lot. ACTION: defer income to the straw sale and add a double-count guard in `market-sale-paths.ts#settledLotPriceCents`.
- **EC-023 [High]** — open. `engine/market-sale-paths.ts:271` requires `stateDerivedValueFactor === true`; `tools/registry/logistics.ts:1629-1662` forwards only `settledValueFactor`. ACTION: forward `stateDerivedValueFactor: true` alongside `settledValueFactor` for persisted sugar-beet factors.
- **EB-007 [High]** — open. `tools/livestock/registry-apiary-contracts.ts:316-431` accepts a contract with `feeCentsPerHive` but no `feePosted` marker or fee debit; `engine/bees.ts:1557-1613` settles a `booking` kind only at Night. ACTION: post a once-only deposit at acceptance with a `feePosted` marker.
- **EB-010 [High]** — open. No `hire_inspector` tool anywhere under `tools/` or `engine/`; audits seeded at `engine/certifications.ts:477`, tool surface at `tools/registry/compliance.ts:903`. ACTION: expose the seeded audit schedule in `get_certifications` or add a bookable inspector tool.
- **EB-021 [High]** — open. `tools/registry/machinery/hire-contractor.ts:1007` calls `applyForageWorkOrderCompletion`; :1167 calls `applyHaulWorkOrder` (catalogless harvest branch still present). ACTION: make hires recorded-only and gate harvest on the crops catalog.
- **EB-030 [High]** — open. `tools/registry/finance.ts:1186` `get_lender`; :1324 admits "provisional lenders catalog is not wired to a named counterparty"; `catalog/data/realism/lenders.json` is a stub. ACTION: add a named lender catalog row loaded by `loadCatalogBundle`.
- **EB-036 [High]** — open. `engine/insurance-engine.ts:64-81` `INSURANCE_ADJUSTER_SERVICE` is a descriptor (`standingNeutral: true`) with no named person/contact/service area. ACTION: add a catalogued adjuster identity.
- **EB-040 [High]** — open. `engine/market-advice.ts:68` cap and `:438-455` `adviceSalePriceMultiplier` have no settlement consumer. ACTION: add topic-specific settlement bridges or mark non-price topics `advisoryOnly`.
- **EB-151 [High]** — open. `catalog/data/certifications/certifications.json:8` `transition_years: 3` (also :66/:79 = 1); `engine/certifications.ts:180` rejects when `transition_years * 365 > 365 - day`. ACTION: set `transition_years: 0` for in-year programs or label premium carryover-only.
- **EC2-032 [Critical]** — open. `tools/registry/structures.ts:317` enum is `['barn','machine_shed','grain_bin_hopper']`; `engine/infrastructure-assets.ts:439` `buildFlowerCoolerStructure` has no caller. ACTION: add `flower_cooler` to the enum and dispatch to the builder.
- **EC2-029 [High]** — open. `engine/nutrient-timing.ts:340-356` honors caller `expiredOverride`; `tools/registry-work-orders.ts:1076-1098` forwards caller `expiredStock`/`expiryDay`/`expiredOverride` without consulting inventory lots. ACTION: derive expiry from reserved lots and gate/remove the override.
- **EC2-022 [High]** — open. `catalog/data/products/seed.json:246,262` has `seed-cut_flowers`/`seed-sunflower_flowers` but no `plug-*` SKU or tray/cell unit. ACTION: add plug SKUs with a validated unit/price, or remove the plug claim from design docs.
- **EC2-023 [High]** — open. `catalog/data/varieties/varieties.json` and `engine/varieties.ts:136-152` carry only oilseed `sunflower` rows; no `cut_flowers`/`sunflower_flowers` variety rows. ACTION: add at least one catalog and engine flower variety with GDD/maturity offsets.

## Already fixed (drop)

All 27 Inventory-B ALREADY-FIXED entries verified present in current source (a few inventory line numbers are stale; the fixes are not):

- **EB-002** — fixed. `engine/consultation.ts#consultationAlerts:1283-1364`, `consultEnablingTool:1068` (all-specialist freshness-checked advice). Drop.
- **EB-003** — fixed. `engine/consultation.ts#cancelConsultation:1365-1445`, forfeiture postings at :1392/:1409. Drop.
- **EB-020** — fixed. `engine/observe-views.ts:3151,3174` both use `options.seed ?? 'farmbench'`. Drop.
- **EB-066** — fixed. `engine/labor.ts#flowerCutHoursForAcres:187`, `#FLOWER_CUT_HOURS_PER_ACRE:19`; `engine/labor-system.ts:832-845`. Drop.
- **EB-067** — fixed. `engine/workforce.ts#WORKER_SPECIALTIES:34` (`flower_cutter`); `engine/scheduler/index.ts:252`; `engine/task-assignments.ts:448`. Drop.
- **EB-068** — fixed. `engine/labor.ts#ownerLaborCostCents:583`; `engine/labor-system.ts:938`. Drop.
- **EB-069** — fixed. `engine/task-assignments.ts#TASK_KIND_SPECS:159` (`flower_cut`); `engine/workforce.ts:94,122`. Drop.
- **EB-074** — fixed. `engine/community.ts#pricedStandingPoints:388`, `#communityReport:400-481` publishes `pricedStanding`/`donatedPoints`; `tools/registry/community.ts:423`. Drop.
- **EB-099** — fixed. `tools/input-schema-fallbacks.ts:139,156` add `request_credit`/`file_lender_package` aliases (inventory cites stale :1183-1201). Drop.
- **EB-100** — fixed. `tools/registry/finance.ts:1785` `NO_OUTSTANDING_CALL`. Drop.
- **EB-101** — fixed. `tools/registry/finance.ts:1914` `CALL_ALREADY_SCHEDULED`. Drop.
- **EB-104** — fixed. `engine/coop-system.ts:321-323` year-wrap arithmetic. Drop.
- **EB-106** — fixed. `engine/finance/insurance-night.ts:204,234` `accounts_payable` fine posting. Drop.
- **EB-109** — fixed. `tools/registry/finance.ts:506-508` `periodRatePct`/`chargedThroughDay`. Drop.
- **EB-110** — fixed. `engine/finance.ts:655-667` `emergency_micro_seq` monotonic counter. Drop.
- **EB-111** — fixed. `engine/flower-enterprise.ts#flowerEnterpriseBudget:72`; live caller `tools/registry/diversification.ts:640`. Drop.
- **EB-112** — fixed. `engine/flower-enterprise.ts#flowerEnterpriseObservation:138`; `engine/observe-views.ts:3061`. Drop.
- **EB-113** — fixed. `engine/labor.ts#postFlowerCutLabour:216`; called at `engine/crop-completion.ts:1419`. Drop.
- **EB-115** — fixed. `tools/registry/quotes.ts:684-687` `spotForCrop(contract.cropId)` (inventory cites 682-686). Drop.
- **EB-119** — fixed. `tools/registry/finance-credit.ts:195` `DUPLICATE_CREDIT_REQUEST`. Drop.
- **EB-120** — fixed. `tools/registry/finance-credit.ts:308` excludes `SUPPLIER_HOLD` from denial marker. Drop.
- **EB-130** — fixed. `tools/registry/finance.ts:562` `ALREADY_REFINANCED` guard; :579-586 unique sequence. Drop.
- **EB-137** — fixed. `engine/ecosystem-markets.ts#ecosystemStackingConflict:263`, used :470, `PROGRAM_CONFLICT` :481. Drop.
- **EB-138** — fixed. `engine/ecosystem-markets.ts#ecosystemEnrollmentDuplicate:277`. Drop.
- **EB-144** — fixed. `tools/registry/programs.ts:332-333` event-linked claim required for `apply_grant`. Drop.
- **EB-147** — fixed. `engine/observe-views.ts:675-692` `salesView` now calls `certificationRecordsComplete`. Drop.
- **EB-156** — fixed. `engine/credit.ts#OVERDRAFT_DISTRESS_FEE_MARKER_PREFIX:434`, `#applyOverdraftDistress:581`. Drop.

Inventory-A ALREADY-FIXED:

- **EC-035** — fixed. `engine/livestock-ration.ts:80` `required: ['hay', 'sheep-mineral']`. Drop.

All 8 Inventory-C ALREADY-FIXED:

- **EC2-036** — fixed. `tools/registry/water.ts:259-295` prices with `field.acres` (:291) and puts caller `acres` in `ignoredArgs` (:282). Drop.
- **EC2-038** — fixed. `tools/registry/water.ts:185-190` `recommendationBlocked` with reason and `enablingTool`. Drop.
- **EC2-039** — fixed. `tools/registry/water.ts:216-229` publishes `winterisation`/`burst`/`burstUntilDay`. Drop.
- **EC2-049** — fixed. `engine/waste-system.ts#activatePollutionRider:695` wired at `tools/registry/manure.ts:809` (inventory "Source" section claiming no tool writes the rider is stale). Drop.
- **EC2-060** — fixed. `engine/scoring.ts#npcCapacityNavAdjustmentCents:958-974`, applied :1025-1047 (inventory "Source" claiming zero arena references is stale). Drop.
- **EC2-061** — fixed. `engine/competitor-arena.ts#elevatorSlots:109-147` sums all catalog competitors capped at :120-123, per-row `bookedUnits` :140. Drop.
- **EC2-062** — fixed. `tools/registry/advanced-systems.ts:2053,2075,2081` call `shareArenaCapacity`, `clearSharedMarket`, `relativeNavRanking`. Drop.
- **EC2-064** — fixed. `tools/registry/advanced-systems.ts:2081,2115` publishes `relativeNavRows`. Drop.

NEEDS-VERIFICATION entries that resolve to already-fixed code:

- **EC2-018** — fixed. `engine/soil-amendments.ts:90-98` window helper, `applySoilAmendment:207` returns `OUT_OF_WINDOW` at :215-217. Drop.
- **EC2-019** — fixed. `engine/soil-amendments.ts#amendmentAlerts:359-402` emits `enablingTool: 'apply_soil_amendment'` at :387/:396, matching the registered tool at `tools/registry/soil-amendments.ts:21`. Inventory line numbers (:279/:288) stale. Drop (any residual prompt wording is doc-only).
- **EC2-037** — fixed. `engine/water-rights.ts#applyIrrigateCompletion:1146-1213` emits typed `WATER_RIGHT_EXPIRED`/`NO_WATER_RIGHT` (:1115-1116, :1193) with `enablingTool: 'buy_water_right'` (:1204) and fails the order via `failIrrigationOrder` (:1206). Drop.
- **EC2-045** — fixed. `tools/registry/field-work.ts:746-758` `scout_field` now exposes `manureStorage` with `daysToFull` and `manureStorageEnablingTool: 'manage_manure'`. Drop.
- **EC2-075** — fixed. `tools/registry/info-advice.ts:399-410` emits `expiredSubscriptionIds`, `inactiveOfferId` and `enablingTool: 'subscribe'` in `get_advice` data. Drop.

Stale CONFIRMED-OPEN entry caught by spot-check:

- **EB-005** — fixed (inventory stale). `engine/consultation.ts#ConsultDeliverableKind:193-196` includes `tax_election` and `tax_return_filing`; `advanceConsultationNight:602-617` emits year-stamped keys (`TAX_ELECTION_PREFIX`, `TAX_FILED_PREFIX`), persisted in `taxDeliverables` (:639/:664) and surfaced at `tools/registry/consultation.ts:234`. Drop.

## Doc-only (drop from code work)

These are prompt/lat.md drift, probe-artifact requests, or disclosure-only changes. Engine values/behaviour are correct; no source edit is warranted.

NEEDS-VERIFICATION entries resolving to probe/doc artifacts:

- **EB-028** — not a code bug; requires authorized fixed-seed A/B probe (`engine/market-advice.ts` cap only). No source edit.
- **EB-043** — not a code bug; fixed-seed advice-led vs baseline probe. No source edit.
- **EB-053** — not a code bug; authorize and execute a fixed-seed dispatcher run. No source edit.
- **EB-082** — not a code bug; fixed-seed foreman durability probe + snapshot. No source edit.
- **EB-107** — not a code bug; add/run an insurance cash/claim lens. No source edit.
- **EB-124** — not a code bug; add/run an operating-line interest lens. No source edit.
- **EB-128** — not a code bug; add/run a fixed-seed option lens. No source edit.
- **EB-129** — not a code bug; add/run a fixed-seed term-loan lens. No source edit.
- **EC2-008** — artifact only; add a dated parcel-attributed probe artifact, separate from whole-farm reference. No source change.
- **EC2-026** — prompt catalog counts/seed-SKU/variety claims stale; refresh prompt/design note. No source change.
- **EC2-040** — tariff deterministic and caller override already echoed in `ignoredArgs` (`tools/registry/water.ts:281-287`, stamped :334-337); document as a locked contract term. No source change.
- **EC2-041** — `catalog/data/water/water.json:3-26` has only `domestic_well`/`river_surface_right`; reclaimed branch is a documented extension point. No source change unless a catalog row is desired.
- **EC2-047** — name `MANURE_STORAGE_KINDS` as pricing/capacity authority and identify species/duty tables separately in docs. No source change.
- **EC2-051** — engine correct: `engine/wildlife.ts:216-222` uses `max(0,1−|day−200|/100)` and :219 explicitly rejects a 0.25 baseline; correct the prompt formula.
- **EC2-052** — engine correct: `MAX_WILDLIFE_DAMAGE_SHARE = 0.18` (`engine/wildlife.ts:147`); update prompt from 0.4.
- **EC2-053** — engine caps are module constants with state-age filtering (`engine/wildlife.ts:132,135,141,494-505`); reword prompt.
- **EC2-054** — engine correct: crow `vulnerableFromDay=40`/`vulnerableToDay=260` (`engine/wildlife.ts:54-55`); update prompt from 40–140.
- **EC2-055** — engine publishes `Rabbits` (`engine/wildlife.ts:69`); align prompt display name.
- **EC2-065** — no cross-reference from competitor arena to apiary state; declare apiary contention out of scope. No source change.
- **EC2-077** — feed-mill receiving band is provisional; publish confidence alongside `remainingBu` or document; do not allow tool override. No engine change required.
- **EC2-079** — no runtime probe artifact in scope; add a dated fixed-seed dispatcher artifact. No source change.

CONFIRMED-OPEN entries that are actually prompt/lat.md drift (flagged per task 4):

- **EC-007** — correct prompt symbol table to `engine/observe-views.ts#solarMjToday` (currently :1752, inventory :1620 stale); mark `ENERGY_CONTRACTED_FLOOR_SHARE` exported-but-not-tool-callable (`engine/diversified-enterprises.ts:105`) and `ENERGY_REVENUE_CENTS_PER_KWH` private (:103). No code change.
- **EC-008** — label alfalfa day 250 / sugar-beet day 130 as advisory non-RMA deadlines and `corn_early` as provisional RMA alias. Engine constants are correct. No code change.
- **EC-010** — verification limit: "no source fix claimed by the reports". Add authorized `--seed 1` regression artifacts per domain; not a source defect.
- **EC-012** — repoint symbol tables to current owners: `barleyProteinPctFromNitrogen` → `engine/crop-nutrients.ts:132` (not a stale owner), `applyFlowerHarvestCompletion`, `engine/state/invariants-livestock.ts#assertApiaryContracts`, `engine/species-husbandry.ts#SPECIES_CHORES`. No engine change.
- **EC-013** — replace stale literals in brief/lat with citations of live symbols (`WOOL_CENTS_PER_LB`, `CULL_PRODUCT_BY_SPECIES`, `WEAN_MIN_WEIGHT_SHARE`, genetics `_lb` units). Do not change engine values or goldens.
- **EC-022** — update prompt scope to allow the flower-only dried-bunch line and state no oilseed crush path exists from a flower lot. No code change.
- **EC-033** — document 5000c as catalog offer floor (`catalog/data/apiary/apiary.json:9`) and 7750c as calibrated settlement baseline (`engine/calibrated-livestock.ts:327`). No code change.
- **EC-036** — state guardian dogs and ponds use generic health/survival seams. No code change.
- **EC-039** — describe `autoMilking` (`engine/automation-effects.ts:237-268`) as a stamped clock consumed by `advanceHerdForTick`, with `milkAndBlock` as the gated authority. No code change.
- **EC-042** — repoint stage-7 NAV citation to `engine/scoring.ts#structureWriteDownCents`; scope `energyCapacityFactor` (`engine/diversified-enterprises.ts:120-123`) to settlement/uptime. Both effects exist; no code change.
- **EB-006** — map prompt vocabulary to `engine/reputation.ts#reputationBand:99`; note `engine/lender.ts#lenderStandingBand:1040` is separate (inventory cites :993 stale). No source change.
- **EB-009** — `pollinationOffers` is tool-private (`tools/livestock/registry-apiary-contracts.ts:67`); correct `lat.md`/prompt citation, do not duplicate generator. No code change.
- **EB-012** — surface outlet-certification requirement in docs; explicitly doc-only in inventory. No engine change.
- **EB-014** — prompt names `nextWeekWithCapacity` but live scan uses `engine/contractor-capacity.ts#nextWeekWithCapacityFor:238-260`; correct prompt. No code change.
- **EB-029** — accuracy/band floor are table-derived (`engine/info-network.ts:296,337-376`); correct docs. No code change.
- **EB-033** — `lat.md/compliance-trade.md:55` lists 6 check kinds vs 8 in `engine/state/foundation-seams.ts#VERIFY_CHECK_KINDS:60`; enumerate all eight in lat.md. No code change.
- **EB-034** — correct prompt/lat citations to the three registered residue-lab tools, not `engine/food-safety.ts` helpers. No code change.
- **EB-048** — clarify paid fidelity narrows confidence intervals, not physical storm/frost probability. No code change.
- **EB-049** — document tile settlement capitalisation in `structures` (`hire-contractor.ts:1120`, `coop-system.ts:1164`). No code change.
- **EB-055** — document two-phase wage settlement (`engine/labor-system.ts:1053-1078,1100-1226`; `labor-payroll.ts:19`). No code change.
- **EB-056** — correct doc wording to `workerSeams.specialty`; do not fabricate `WorkerState.specialty`. No code change.
- **EB-057** — only `engine/labour-management.ts` exists; correct all American-spelling citations. No code change.
- **EB-059** — cite `ROLE_WAGE_BAND`/`engine/labour-management.ts:139-145` and correct the operator floor. No code change.
- **EB-060** — correct design-doc citation to `engine/machinery-system.ts`/`engine/scheduler/machine-capability.ts`. No code change.
- **EB-063** — replace stale `OWNER_WORK_OUTCOME` with `OwnerWorkOutcome:575`/`ownerWorkOutcome:594` in `engine/labor.ts`. No code change.
- **EB-064** — label the 12h/1.5x owner-operator band provisional (`engine/labor.ts:437-440`). No code change.
- **EB-065** — document dual owner-hour accounting (`scheduler/capacity.ts:382-384`, `engine/labor.ts:503-511`). No code change.
- **EB-077** — clarify `OUT_OF_HOURS` uses catalog `deliverySlots`, not the 10h constant (`engine/elevator.ts:43,149-174`). No code change.
- **EB-080** — document `availableAt` read-gating (`soil-test.ts:318,399-420`); optional pending count. No code change.
- **EB-081** — state specialties/cert exams apply only to mapped machine/spray/dairy/care operations. No code change.
- **EB-083** — describe the allowlist/blocklist split accurately (`delegation.ts:428-455`, `tools/registry/labor.ts:1164`). No code change.
- **EB-084** — update the stale 0.9 comment to cite `supplierStandingFactor`/`reputationServiceFeeMultiplier` (`engine/input-market.ts:622-628`). No code change.
- **EB-089** — describe spray relevance as farm-kind/proximity based, not `sensitive_crop`. No code change.
- **EB-093** — align tool description with `effectiveSpecialty` cert-equivalence (`engine/scheduler/index.ts:334-341`). No code change.
- **EB-105** — relabel 15/137/200 as legacy; calibrated deadlines are `RMA_DEADLINES` 74/196/227 (`engine/calibrated-finance.ts:216-219`). No code change.
- **EB-108** — disclose `standingNeutral: true` (`engine/insurance-engine.ts:64-68`) in the design doc. No code change.
- **EB-117** — correct audit citations only (`specialty-contracts.ts:169-183`, `market-sale-paths.ts:98`, `timing-curves.ts:1036`). No code change.
- **EB-118** — underscore constants are aliases; no code change required.
- **EB-150** — reword the `engine/certifications.ts:5-9` header comment to "premium withheld and fraud priced". No code change.
- **EC2-007** — state the actual catalog acquisition basis per parcel (`catalog/data/parcels.json`, `tools/registry/leases.ts#buy_land`). No code change.
- **EC2-057 [CONFIRMED-OPEN in inventory]** — report itself states no engine fix warranted; bearing gate and `noMonetizationPath`/`yearsToBearing` disclosures are live (`engine/perennial-blocks.ts:761-779`, `tools/registry/perennial-blocks.ts:495-582`). Classify as a capital/NAV play in docs; no code change.
- **EC2-058** — disclose the NAV-versus-salvage basis gap (`engine/crop-valuation.ts#perennialStandValueCents:70` vs `engine/perennial-blocks.ts#removeBlock:648-668`) in `get_perennial_status`; reconcile only if parity is required. No settlement change.

## Mischaracterised (drop)

- **EB-098** — informational only; "Report fix: None (informational)". Lien sale-outlet enumeration needs no code change; re-run only if livestock collateral becomes pledgeable. Drop.
- **EB-157** — the only concrete delta publishers are `engine/diversified-enterprises.ts:699,921,994` (`navDeltaCents` for energy/digester via `energyNavDeltaCentsPerAcre`/`digesterNavDeltaCents`) and `tools/registry/diversification.ts:527`; none is a whole-farm `computeNav` delta, and the inventory cites no concrete seam ("delta basis not concretely cited"). No code change without a specified publisher; resolve as doc/citation drift. Drop.
