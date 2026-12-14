# Core plan 07 - Cross-system seams, sensors and consequence contracts

> **Bundle:** digests C19 (12 seam/sensor/information entities) and C46 (12 cross-system consequence contracts) - 24 audits.
> **Evidence:** 325 findings - C0 H9 M50 L62. Source-verified; runtime never re-probed.
> **Read with:** `core_proposals/08-observation-and-facade.md`, `core_proposals/05-infrastructure-power-automation.md`, plans 01 (machinery), 02 (livestock), 06 (finance).
> **CORE_BACKLOG modules in scope:** observe, facade, sensor-content, machinery-repair, markets, storage-logistics, food-safety, weather, compliance-system, scoring.

## 1. Why this bundle

The seam audits ask: does one quantity have one authority across the paths that
read, price and settle it? The consequence-contract audits ask: does a
consequence that is computed actually persist, propagate and survive a year
boundary? Together they cover the plumbing that every other plan depends on -
which is why the two P0s here (repair pricing and the `sell_spot` unknown-lot
fallback) are cheap fixes with outsized blast radius.

## 2. Evidence base

| Slice | Audits | Severity | Richest |
|---|---|---|---|
| C19 seams/sensors | 12 | H6 M28 L40 | rain-gauge and yield-monitor (10 each), market-data-terminal (9), manure-digester-power-nutrient (8) |
| C46 contracts | 12 | H3 M22 L22 | 07-valuation-refusal (8, 1H 5M 2L), 02-neglect-clock (6) |

Cross-audit identity: `MT-02..MT-06 ~ RG-03..RG-09 ~ YM-03..YM-08` are one sensor-root set; `LIEN-05/WR-06/FBE-09` and the outlet-gate family recur in plans 02/05/06/17.

## 3. Shared root causes

1. **Parallel paths instead of one shared gate** - outlets, prevented planting vs crop loss, view vs enforcement, advisory vs settlement.
2. **One derived value computed in several places** - sensor focus, soil-test freshness, maintenance floor, credit rating terms.
3. **Expiry/lifetime not propagated** from the asset record to mirrors and readouts.
4. **Boundary declarations do not match handler capabilities.**
5. **Absolute-time stamps missing; bare day arithmetic on `(yearIndex, day)` state.**
6. **Caller-supplied values trusted over persisted state.**
7. **Bounded/partial state silently disables guards** - `recentTasks` ring, missing stamps.
8. **Consequence written only to a notice, never to state.**

## 4. Work packages

### WP-S01 One lot-outlet settlement gate (P0/P1)
- **Problem:** Co-op delivery, donation, specialty contract, power export, elevator and livestock-product outlets implement their own settlement; a held/pledged lot can be sold or donated. `sell_spot` with an unknown named `lotId` skips the hold gate and retargets the sale to another lot of the same product.
- **Evidence:** `collateral-lien-rating-solvency#F1`, `storage-drying-sale-grade-single-gate#F1`, `#F2`, `manure-digester-power-nutrient#F6`, `07-valuation-refusal-and-distressed-sale#F07-01`, `#F07-02`..`#F07-04`, `03-chain-reaction-and-cross-entity-propagation#F3`.
- **Files:** `registry/community.ts#deliver_to_coop` (726-741), `#donate` (1475-1493), `markets-specialty.ts#settle_specialty_contract` (1259-1305), `diversification.ts#powerExportLienBlock` (82-125), `lender.ts#lienSaleGuard` (846-873), `drying.ts#effectiveGradeForLot`, `food-safety.ts#lotGradeHoldQuarantineBlock`, `markets-tool-sell-spot.ts#sellSpotToolEntries` (404-436, 751-779), `markets.ts#sellSpot` (806-811), `registry/logistics.ts#settle_elevator`, `registry-livestock-sales.ts`.
- **Change:** One shared lot-outlet helper that refuses on lien without release, prices with `effectiveGradeForLot`, runs `lotConsumptionBlock` (hold/quarantine/traceability/residue/withdrawal), returns the guard's `enablingTool`, and owns the drying-fee credit; route every outlet through it. Return `UNKNOWN_LOT` when a named lot is absent and never fall back to product lookup.
- **Acceptance:** a pledged, held or heating lot is refused identically at every outlet with no posting; after release or cleanup all outlets settle; an unknown `lotId` returns `UNKNOWN_LOT` with unchanged cash, inventory and state hash; a clean hauled lot still reconciles.

### WP-S02 One machinery repair price authority (P0)
- **Problem:** `dealerRepairQuoteCents` prices the condition gain from the pre-repair resale basis (floor 1¢) while `repairMachine` restores full-condition resale; the shop prices the same gain from `fullConditionValueCents`, so the two differ by orders of magnitude (a condition-0 machine repaired to 100 for one cent). A breakdown stamps `readyTick` but not `repairTimeDays`, so cover is quoted for a shorter downtime.
- **Evidence:** `09-maintenance-debt-and-capacity-cascade#F09-01`, `#F09-02`, `#F09-03`, `11-recovery-remediation-and-residual-damage#F11-01`.
- **Files:** `machinery.ts#dealerRepairQuoteCents`, `#repairQuoteCents`, `#machineRepairQuote`, `machinery-system.ts#runScheduledMaintenance` (500-517), `shop.ts` (325-328, 499-536).
- **Change:** Price the gain from the basis it restores (`repairQuoteCents(fullConditionValueCents(machine), gain, express)` or floor at a published share of `repairValueGainCents`); bound Night maintenance to wear since `lastServiceEngineHours`; set `repairTimeDays` on the breakdown path.
- **Acceptance:** a condition-0 machine repaired to 100 charges at least the published share of restored value and posts once (replay `ALREADY_SETTLED`); Night service of 5-point wear restores 5 points at the published fee; a booked repair's cover quote matches its real downtime.
- **Coordination:** same repair economy as plan 01 WP-M07; one owner across both.

### WP-S03 Livestock sale-gate distance from persisted state (P1)
- **Problem:** `livestockSaleGate` prefers a caller `distanceToInfectedPremisesMiles` over the persisted one, and the unresolved-distance fallback is avian-only, so non-avian herds in an active zone are not blocked.
- **Evidence:** `01-consequence-state-contract#F1`, `03-chain-reaction-and-cross-entity-propagation#F1`, `04-contagion-biosecurity-and-quarantine#F1`.
- **Files:** `livestock-sale-gate.ts#livestockSaleGate` (290, 456, 610, 641-655), `#persistedZoneDistanceMiles`, `livestock-reportable.ts#insideStandstillRadius`, `#insideControlZone`.
- **Change:** Derive distance only from persisted premises state (delete the caller field or use it only when persisted is undefined and never to widen); return `CONTROL_ZONE_BLOCK` for every species when a zone is active and distance is unresolved.
- **Acceptance:** two herds on linked premises 2 miles from an HPAI herd are blocked with the zone's `daysRemaining` even with caller distance 30; a 30-mile herd proceeds; no active zone leaves the path unchanged.

### WP-S04 Care-state authority and exactly-once claims (P1)
- **Problem:** Care penalties derive only from present ledger stamps and neglect only from `healthPenaltyPerDay > 0`; tick reserves force the vet component to 0; a bedding-only ledger creates `herd.care` without feed/water stamps so `daysSinceFed` returns null; ledger-less opening herds never flag neglect. The bounded `recentTasks` ring (20) evicts the oldest claim so a repeat can post cash and health twice. `daysSince` does not clamp future or partial stamps.
- **Evidence:** `02-neglect-and-omission-clock#F1`, `#F2`, `#F4`, `#F6`, `01-consequence-state-contract#F2`, `#F3`, `#F4`, `#F5`.
- **Files:** `care.ts#careStatus`, `#recordCareTask`, `#daysSince`, `#careTaskClaimedThisTick`, `#careTaskClaimedThisDay`, `MAX_CARE_TASK_RECORDS`, `livestock-tick.ts#advanceHerdForTick`.
- **Change:** Decompose `careStatus` per task and gate only feed/water on reserves; seed complete stamp pairs or treat missing as overdue; derive a starvation flag from reserves/health; persist a per-task `lastClaim` map for both guards and keep `recentTasks` display-only; clamp `daysSince` to `max(0, ...)` and reject partial stamps.
- **Acceptance:** a fed herd at health 60 with a 10-day-old vet stamp accrues a vet penalty; a bedding-only ledger with empty feed reserve yields a feed penalty and `neglected=true`; 21 distinct tasks then a same-day repeat of task 1 posts once; a future stamp counts as 0 days.

### WP-S05 Waste-night consequences persisted (P1)
- **Problem:** The standing hit is written to a notice, not state; spill liability is keyed `(spillId, yearIndex)` and posts once per year despite a per-tick cap; a missed collection emits a notice while the notice-to-comply fine has no writer; the dead-stock check uses a midpoint severity.
- **Evidence:** `08-unsellable-output-disposal-and-liability#F08-01`..`#F08-04`, `02-neglect-and-omission-clock#F3`.
- **Files:** `waste-system.ts#wasteStandingHit`, `#wasteLiabilityStamp`, `#wasteInspectionOutcome`, `#advanceWasteNightTick`, `automation.ts#advanceWasteInspectionNight`.
- **Change:** Apply the standing hit once per inspection through the reputation authority; key spill postings by absolute day with summed `alreadyPostedCents`; give missed collection a real fine writer or remove the dead reader; pass per-herd severity.
- **Acceptance:** one uncontained spill over five nights posts five bounded slices summing to no more than the full penalty with no replay duplicate; re-running an inspection posts no second hit; a diseased herd at 60 h is not flagged (72 h window) while a healthy one is.

### WP-S06 Absolute-time stamps for schedules and notices (P2)
- **Problem:** Persisted time is `(yearIndex, day)` but several readers compare bare day numbers or omit the year: compound-campaign steps, the collection-missed guard, `HerdDiseaseState.daysRemaining` (no absolute until), and four readers default a missing `NoticeState.yearIndex` differently. Deep-compaction carryover is disclosed as a settlement input but no year-boundary writer applies it.
- **Evidence:** `10-weather-compounding-and-seasonal-legacy#F10-01`, `#F10-02`, `08-unsellable-output-disposal-and-liability#F08-04`, `04-contagion-biosecurity-and-quarantine#F3`, `06-year-boundary-and-multi-season-memory#F1`, `#F3`.
- **Files:** `weather-compound-disasters`, `events`, `waste-system`, `automation`, `herd-care-state`, `livestock-disease`, `record-state`, `observe-alerts`, `compliance`, `community`, `insurance-engine`, `soil-grading.ts#deepCompactionCarryover`, `scoring.ts#computeNav`.
- **Change:** Store absolute ordinals or year+day and compare ordinals; persist fired step ids or clear the campaign after the last step; add `untilYearIndex`/`untilDay` or an episode-link invariant; reject or migrate notices lacking `yearIndex`; apply deep-compaction carry once per boundary under an idempotent stamp or label it advisory.
- **Acceptance:** a campaign armed day 363 fires its day-367 step on year-1 day 2 exactly once and never again; a pickup across the boundary emits one miss; the disease countdown stays monotone; every notice reader sees the same year; the boundary carry equals the disclosed value exactly once.

### WP-S07 Elevator settlement single reputation authority (P1)
- **Problem:** `settledLotPriceCents(counterpartyScore)` already applies the reputation price multiplier, then `applyReputationTermsToSettlement` applies the terms multiplier again; an invalid `quantityBu` is clamped and later throws `RangeError` (mapped to `HARNESS_ERROR`); the delivery-miss penalty splits by `lot.quantity` rather than sold quantity.
- **Evidence:** `07-valuation-refusal-and-distressed-sale#F07-05`, `#F07-07`, `#F07-08`.
- **Files:** `market-sale-paths.ts` (614-628), `logistics.ts` (1604-1607, 1755, 1808-1811), `elevator.ts` (1312-1323), `tool-codes.ts`.
- **Change:** One reputation authority (drop the score at the price stage or remove the terms stage and record the choice); validate quantity at the handler with `VALIDATION_ERROR`; pass the sold quantity into the penalty split.
- **Acceptance:** at score 100 elevator cash equals the single-multiplier spot quote for the same lot/grade; `quantityBu: 0` and `0.5` return `VALIDATION_ERROR` with `harness:false` and unchanged state; a half-lot sale deducts the full penalty from the half.

### WP-S08 Storage risk readouts share the sale-gate authority (P2)
- **Problem:** Three separate mycotoxin/spoilage computations exist: the pre-sale readout omits the co-storage uplift; the next-day spoilage estimate omits the bin-prep multiplier and Night dispatch; the dockage readout hard-codes 20 C with no catalog profile.
- **Evidence:** `05-storage-cold-chain-and-quality-cascade#F1`..`#F3`.
- **Files:** `drying.ts#grainStorageRiskReadout`, `#effectiveGradeForLot`, `#coStoredMycotoxinRisk`, `#grainNightShrinkLoss`, `#mycotoxinRiskContextForLot`, `observe-views-slices.ts` (316-329).
- **Change:** One `lotMycotoxinRiskIndex(lot, mates)` used by gate, readout and inspection; reuse `grainNightShrinkLoss` with the structure's prep multiplier.
- **Acceptance:** a clean lot beside a high-risk mate has a readout index equal to the gate's; a neglected bin's readout matches one night of Night loss.

### WP-S09 Regime-aware weather in every gate (P1)
- **Problem:** Settlement resolves `weatherForField({climate: state.climate})` while agent gates call `dailyWeather(seed, day)` without the regime, so frost/harvest decisions can disagree with crop-kill settlement under heat or cool regimes.
- **Evidence:** `10-weather-compounding-and-seasonal-legacy#F10-03`.
- **Files:** `weather.ts#applyClimateRegime`, `water-operations.ts` (287) `frostHarvestGateForField`, `agronomy-field-weather`, `crop-operations`, `crop-completion-harvest`, `scheduler`, `observe-views`.
- **Change:** Route every gate/read through `weatherForStateRead` (or pass `state.climate`), keeping `weatherForField` for the microclimate offset; make the frost parity assertion compare regime-aware paths.
- **Acceptance:** neutral regime leaves both paths identical; under a cool regime the gate's `tMinC` equals the settlement basis within the frost-pocket offset and its decision matches whether the stand freezes.

### WP-S10 Observation accountability and published authorities (P2)
- **Problem:** The forced-liquidation alert advertises `sell_spot` even after bankruptcy blocks mutations and covers only crop sales; delayed observability withholds alerts without disclosure; several exported settlement/observation authorities have no live caller (`elevatorSettlementWithReputation`, `ticketGradeDiscountCents`, `storageCarryVsSpot`, `buildBriefing`, `validateRegisteredToolReferenceStrict`).
- **Evidence:** `12-observation-alerts-and-agent-accountability#F12-01`..`#F12-03`, `07-valuation-refusal-and-distressed-sale#F07-06`.
- **Files:** `scoring.ts#forcedWindowDeadline`, `observability.ts#applyObservability`, `elevator.ts`, `observe.ts`, `enabling-tool-integrity.ts`.
- **Change:** Choose the enabling tool from gap contents and termination state; add withheld-alert counts and bounded critical ids to delayed notes; wire the authorities where intended or mark them `@intentional-unwired` with rationale; wire the strict validator at the session boundary or document the boot assertion as sole authority.
- **Acceptance:** the imminent alert names a callable tool and a registered read once terminated; a persisted unregistered reference is flagged `UNKNOWN_TOOL` by the live path.

### WP-S11 Residue consequence path (P2)
- **Problem:** `sprayResidueRefusal` has no caller outside its module; a failed lot residue test persists forever with no verified re-sample path (unlike honey).
- **Evidence:** `11-recovery-remediation-and-residual-damage#F11-02`, `#F11-03`.
- **Files:** `sprayer-hygiene.ts#sprayResidueRefusal`, `food-safety.ts#lotConsumptionBlock`, `#residueTestOutcome`, `#clearApiaryResidueViolation`.
- **Change:** Call the refusal from the shared lot gate and register `RESIDUE_REFUSAL` in the domain-rejection set; add a paid verified re-sample with a distinct once key or document a failed test as terminal.
- **Acceptance:** a contaminated lot is refused at sale and donation with `manage_sprayer clean` as enabling tool and no cash, and sells after cleanout; a passing re-sample moves the NAV bucket without a second disposal charge.

### WP-S12 Processor acceptance from persisted herd truth (P2)
- **Problem:** `processorDeliveryAcceptance` takes `clinicalSick`/`quarantined`/`withdrawalActive` as caller arguments; both current call sites gate first, so this is latent.
- **Evidence:** `03-chain-reaction-and-cross-entity-propagation#F2`, `04-contagion-biosecurity-and-quarantine#F2`.
- **Files:** `livestock-processing.ts#processorDeliveryAcceptance`, `markets`, `registry-livestock-depth`.
- **Change:** Require the `LivestockSaleGateResult` (or `HerdState`) and derive the booleans internally; reject when absent or `allowed=false`.
- **Acceptance:** a herd with active withdrawal is refused with head unchanged; a clean herd is accepted once.

### WP-S13 Sensor market: duplicates, lifetime caps and catalog parity (P1/P2)
- **Problem:** `buy_sensor quantity>1` bypasses the duplicate guard (identical devices stack, irrigation noise floors at 0.15); `MAX_SENSORS` counts lifetime-expired records that are never pruned; the bundled sensor catalog disagrees with `SENSOR_CATALOG` in price, scope and content; farm-wide devices bought with a field id are silently demoted and then block replacement; subscription records/limits/expiry drift from the catalog.
- **Evidence:** `market-data-terminal#MT-01`..`#MT-04`, `rain-gauge#RG-03`, `#RG-04`, `#RG-06`, `yield-monitor#YM-03`..`#YM-05`, `soil-moisture-probe#SMP-03`, `#SMP-04`, `farm-weather-station#WST-01`, `prepaid-subscriptions#PS-02`..`#PS-06`.
- **Files:** `registry/info-economy.ts` (296-376, 111, 344-350, 304-343, 425-505, 544-573), `engine/sensor-irrigation.ts` (167-192), `engine/info-sensors.ts#activeSensors` (156-169), `#SENSOR_CATALOG` (34-95), `catalog/data/sensors/sensors.json`, `public/catalog.ts` (133), `engine/state/invariants-community.ts#assertSubscriptions` (281-320), `runner/tool-validation.ts#unsupportedToolArgs` (157-183).
- **Change:** Run the duplicate check per unit; count only `activeSensors` for the cap and prune expired records nightly (optionally add disposal); regenerate the bundled JSON from the engine catalog or label it reference-only with an equality test; reject/ignore `fieldId` for farm-wide devices and normalise installed records; compare subscription records with their catalog definitions and derive caps from the catalog.
- **Acceptance:** `quantity: 10` on one field is refused or reduced while ten probes on ten fields count once; 40 expired sensors allow a new purchase while 40 active return `LIMIT_REACHED`; every engine catalog id is present at equal cost; a station bought with a field id still yields a farm-wide record and multiplier < 1; a forged `noiseMultiplier: 0.01` fails the invariant.

### WP-S14 Sensor effect authority: drift, expiry, focus and readouts (P1/P2)
- **Problem:** Drift is stamped nightly but the band reads install-time noise and `recalibrate_sensor` is unregistered; expired probes/stations stay `active` in the mirror and keep counting after NAV writes them off; sensor focus membership and soil-test freshness are computed in several places; the yield monitor's advertised per-pass observations do not exist; `info.sensors` is outside invariant coverage; owner hours vanish without a wellbeing record; tool metadata promises fields the handler never returns.
- **Evidence:** `farm-weather-station#WST-02`..`#WST-04`, `soil-moisture-probe#SMP-01`, `#SMP-02`, `rain-gauge#RG-01`, `#RG-02`, `#RG-07`..`#RG-09`, `yield-monitor#YM-01`, `#YM-02`, `#YM-06`..`#YM-09`, `market-data-terminal#MT-05`..`#MT-08`.
- **Files:** `engine/sensor-irrigation.ts` (83-150, 162-196, 286-395), `engine/info-sensors.ts#sensorNoiseMultiplier` (185-205), `#sensorKindsForFocus` (209-211), `#sensorResidualCents` (255-262), `engine/info-records.ts#toSensorState` (36-38), `engine/state/sensing-state.ts` (17-43), `registry/info-records.ts` (28-51), `registry/info-economy.ts` (402, 418-445, 648-652), `engine/info-common.ts#addOwnerHours` (39-51), `engine/state/invariants-sensing-marketing-water.ts` (84-126, 579-620), `engine/scoring.ts` (385-407).
- **Change:** Fold drift into effective noise and register a priced `recalibrate_sensor`; stamp expiry on the mirror and filter by it in the multiplier; export one function per derived value and call it everywhere; feed `sensorNoiseMultiplier` into the harvest summary as a bounded noisy estimate or correct the description; validate `info.sensors`; create the wellbeing record or return `NO_OPERATOR`; emit promised fields or narrow descriptions.
- **Acceptance:** after drift the band widens and after recalibration it narrows with 3,500¢ charged once; an expired probe no longer changes advice and reports 0 residual; one gauge yields the same moisture multiplier in scouting and irrigation; a duplicate `info.sensors` id fails fast.

### WP-S15 Digestate and biogas settlement integrity (P1)
- **Problem:** Digestate nutrient hand-off is `min(lot.quantity, max(1, round(acres)))` with N-only `round(appliedKg*0.075)` labelled kg/ha (no acres→ha), dropping P and K; biogas settlement is keyed on the digester instance including `installedDay`, so retire+rebuild pays twice and duplicates the digestate lot id; gross overwrites net and coproduct postings credit cash unchecked.
- **Evidence:** `manure-digester-power-nutrient#F1`, `#F2`, `#F4`, `#F7`, `#F8`.
- **Files:** `engine/diversified-enterprises.ts#applyDigestate` (1557-1595), `#settleBiogasRevenue` (473-499, 1227-1232, 1302), `#retireDiversifiedEnterprise` (1369-1509), `engine/manure-application.ts` (500-546), `engine/soil.ts` (683-692), `catalog/data/products/fertilizer.json`, `registry/diversification.ts` (362-421, 505-543, 642-727), `engine/storage-logistics.ts#consumeInventoryQuantity` (885-931), `engine/observe-views.ts` (1347-1356).
- **Change:** Persist elemental analysis (kg N/P/K per kg) on the digestate lot and compute each rate as `totalNutrientKg/(acres*0.40468564)`, consuming proportionally; key biogas settlement to the farm year, make digestate ids monotonic, assert id uniqueness before append; publish gross and net explicitly and guard coproduct postings on cash; require a work order/operator capacity for `apply_digestate` and reuse the manure winter/setback gates.
- **Acceptance:** the same lot mass on 40 and 400 acres yields the same kg/ha per nutrient and the credited sum equals the lot analysis; build→settle→retire→rebuild→settle in one year returns `ALREADY_SETTLED` with one lot; reported net equals cash delta plus digestate value; application without a spreader/operator is refused with an enabling code.

### WP-S16 Soil-test nitrate credit settled once (P1)
- **Problem:** Night settlement tops the sampled pool back to the measured stock while the recommendation subtracts the same measurement, so it both lowers the N rate and restores the pool; the immediate-credit branch persists no settlement marker; the soil-test fee handler updates cash from the previous field instead of the ledger.
- **Evidence:** `soil-test-nitrate-credit-recommendation#F1`, `#F2`, `#F3`, `#F4`, `#F6`, `soil-moisture-probe#SMP-05`.
- **Files:** `engine/soil-test.ts` (490-570, 790-793), `engine/soil.ts#applyNutrientFlux` (747-788), `engine/nutrient-recommendations.ts` (608, 629-635), `registry/field-work.ts` (1166-1312), `engine/water-rights.ts` (2017-2034).
- **Change:** Stop writing the measured nitrate into the pool (or settle only measured minus modelled baseline) and make recommendation and settlement share one function; delete the immediate credit or stamp the marker; require an operator for sampling; read cash from the ledger.
- **Acceptance:** after settlement `nitrateNitrogenKgHa` is unchanged or rises at most by modelled mineralisation; a second test on an unchanged field settles nothing; a replay is a no-op; `finance.cashCents` equals the ledger cash balance.

### WP-S17 Prevented-planting settlement identity (P1)
- **Problem:** The PP settler pays `pp_paid` markers only, never reads/writes `settledYear`, skips coverage-void/policy-status checks and drops the whole item on any planted acre; the crop-loss indemnity uses `insuredAcres` including PP acres, so small PP shares pay twice and large shares trip the fraud fine; readiness accepts caller-supplied document booleans.
- **Evidence:** `crop-insurance-evidence-indemnity#F1`..`#F4`.
- **Files:** `finance/insurance-night.ts` (192-247, 260-356), `insurance-engine.ts#settleDuePreventedPlanting` (681-827), indemnity (383-411), `#cropClaimReadiness` (1095-1186), `#preventedPlantingAcresBlock` (660-760), `registry/insurance.ts` (843-940).
- **Change:** One policy-year claim identity shared by both paths; subtract PP acres from the indemnity/fraud base; reuse the coverage-void denial helper; scope the planted-acre block to claimed acres; require persisted `documentsFiled`.
- **Acceptance:** PP on 50 of 100 acres then day-365 settlement pays one net indemnity and no fraud fine; a voided or cancelled policy posts nothing; a stand elsewhere reduces only overlapping acres.

### WP-S18 Credit rating propagates into lending terms and margin lifecycle (P1)
- **Problem:** The operating-line draw checks only the package limit, ceiling and collateral; `lenderStandingBand` maps C/D to STABLE and all bands share terms; distress rewrites the rating marker inline instead of `applyCreditRatingEvent`. The margin-call cure deadline is day-of-year scoped and overdue is decided by year mismatch; the observe floor is recomputed from entry price; a call is never cleared on recovery; deposits are not idempotent; option margin shares the futures NAV bucket.
- **Evidence:** `collateral-lien-rating-solvency#F2`..`#F4`, `futures-margin-night-call-solvency#F1`, `#F2`, `#F3`, `#F6`.
- **Files:** `finance.ts#borrowOperatingLine` (273-311), `registry/finance.ts` draw (363-470), `lender.ts#lenderStandingBand` (1264-1276), `#operatingLineLimit` (379-404), band terms (417-425), `credit.ts#applyOverdraftDistress` (624-631), `#applyCreditRatingEvent` (511-532), `market-system.ts` (1247-1352, 1378-1409, 2013-2180), `observe-views.ts` (983-999), `registry/markets.ts#deposit_futures_margin` (1356-1385), `scoring.ts` (851).
- **Change:** One `ratingBandTerms()` authority; feed the remaining band limit into the operating line; refuse D-rated draws with a specific code and enabler; use `applyCreditRatingEvent` from distress; persist an absolute deadline; use one floor helper in view and enforcement; clear or re-stamp on recovery; add a deposit idempotency key; split margin buckets; settle margin on ornamental expiry.
- **Acceptance:** a B-rated farm draws within its limit while a C/D draw beyond the reduced ceiling is refused with code and enabler; a day-200 call liquidates at Night of day 203 and a day-364 call is curable through day 2; recovery then breach gets a fresh 3-day call; a replayed deposit posts once.
- **Coordination:** shared with plan 06 WP-F06/F08.

### WP-S19 Sensor and subscription economics evidence (P2)
- **Problem:** The forced sensor haircut means an immediate NAV loss at purchase and no committed artifact shows payback; `advisory_desk`'s fee waiver covers only zero-cost sources.
- **Evidence:** `market-data-terminal#MT-09`, `rain-gauge#RG-10`, `yield-monitor#YM-10`, `prepaid-subscriptions#PS-05`.
- **Files:** `scoring.ts` (385-407, 918-940, 1097), `info-subscriptions.ts` (72-84), `info-network.ts` (95-114).
- **Change:** Produce a fixed-seed treatment-vs-control artifact per device, or price a covered source so the waiver is real; otherwise state fidelity-only value in the description.
- **Acceptance:** a same-seed run with the device shows a better decision or profit; a run with no relevant activity shows identical profit.

## 5. Suggested session split

| Sub-session | Work packages | Rationale |
|---|---|---|
| A - Outlet & sale gates | WP-S01, WP-S03, WP-S07, WP-S12 | Shared market/logistics files |
| B - Repair & machinery | WP-S02 | P0, one file set |
| C - Livestock care & waste | WP-S04, WP-S05, WP-S06 | Shared care/waste state |
| D - Sensors | WP-S13, WP-S14, WP-S19 | One `info-*` context |
| E - Enterprise seams | WP-S15, WP-S16, WP-S17, WP-S18 | Digester, soil test, insurance, credit |
| F - Readouts & accountability | WP-S08, WP-S09, WP-S10, WP-S11 | Observation/weather/residue |

## 6. Coordination and deferral notes

- Shared files: `markets.ts`, `logistics.ts`, `lender.ts`, `insurance-engine.ts`, `market-system.ts`, `info-*`. Check `LEDGER.json` and `git status` for in-progress claims; defer contended WPs to the back of your queue (see `00-coordination-and-deferral-protocol.md`).
- `core_proposals/08` frames observation/facade backlog items; link it.
- Owner decisions: drying-fee credit policy; bundled catalog authority; digestate elemental analysis; margin bucket naming; subscription pricing vs evidence artifacts.

## 7. Definition of done

- Each P0/P1 WP lands with targeted positive/negative tests and a re-read of one representative audit.
- Only targeted checks; never the full suite or check chain.
- Record closed finding ids per audit path in the progress note.
