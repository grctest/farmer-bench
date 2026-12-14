# Digest C19 - cross-system-seams-sensors
Scope: 12 audits (seams, sensor, information). Severity totals: C0 H6 M28 L40 I0.
Audits digested: collateral-lien-rating-solvency, crop-insurance-evidence-indemnity, futures-margin-night-call-solvency, manure-digester-power-nutrient, soil-test-nitrate-credit-recommendation, storage-drying-sale-grade-single-gate, farm-weather-station, market-data-terminal, rain-gauge, soil-moisture-probe, yield-monitor, prepaid-subscriptions

## Clusters
### K1. Lot-disposal outlets bypass the shared lien, grade and hold gates (2 High, 2 Low; 4 findings across 3 audits)
- Root cause: each outlet (coop delivery, donation, specialty contract, power export) implements its own settlement instead of calling the shared guards; where a guard is reused its enabling tool is discarded and ordering hides the primary reason.
- Modules/files: `registry/community.ts#deliver_to_coop` (:726-741), `#donate` (:1475-1493); `engine/lender.ts#lienSaleGuard` (:846-873); `registry/markets-specialty.ts#settle_specialty_contract` (:1259-1305); `engine/drying.ts#effectiveGradeForLot`; `engine/food-safety.ts#lotGradeHoldQuarantineBlock`; `registry/diversification.ts#powerExportLienBlock` (:82-125); drying-fee credit `registry/logistics.ts` (:1643-1665).
- Representative findings: `collateral-lien-rating-solvency#F1` - pledged grain leaves without lien release; `storage-drying-sale-grade-single-gate#F1` - specialty outlet bypasses grade/hold gate; `manure-digester-power-nutrient#F6` - lien block hardcodes `release_lien`; `storage-drying-sale-grade-single-gate#F2` - drying-fee credit at one outlet only.
- Fix sketch: one shared lot-outlet helper that refuses on lien without release, prices with `effectiveGradeForLot`, runs `lotConsumptionBlock` (hold/quarantine/traceability/residue), returns the guard's `enablingTool`, and owns the drying-fee credit policy; route every outlet through it.
- Acceptance: a pledged, held or heating lot is refused identically at every outlet; after release or cleanup all outlets settle; a caller-supplied grade is still ignored and echoed.
- Priority: P1 - asset can escape the farm and a held lot can be sold; source-verified, not runtime-probed.

### K2. Prevented planting is a parallel settlement path without the crop-loss gates or a shared claim identity (1 High, 1 Medium, 2 Low; 4 findings across 1 audit)
- Root cause: the PP settler pays `pp_paid` markers only, never reads/writes `settledYear`, skips coverage-void/policy-status checks and drops the whole item on any planted acre; the crop-loss indemnity uses `insuredAcres` including PP acres, so small PP shares pay twice and large shares trip the fraud fine; readiness accepts caller-supplied document booleans.
- Modules/files: `engine/finance/insurance-night.ts` (:192-247, :260-356); `engine/insurance-engine.ts#settleDuePreventedPlanting` (:681-827), indemnity (:383-411), `cropClaimReadiness` (:1095-1186), `preventedPlantingAcresBlock` (:660-760); `registry/insurance.ts` (:843-940).
- Representative findings: `crop-insurance-evidence-indemnity#F1` - PP acres stay in indemnity base; `#F2` - PP payout skips void/status gates; `#F4` - any planted acre drops whole PP item; `#F3` - caller-attested readiness inputs.
- Fix sketch: one policy-year claim identity (`pp_claimed` acre marker or `settledYear`/`settledCents` shared by both paths), subtract PP acres from the indemnity/fraud base, reuse the coverage-void denial helper, scope the planted-acre block to claimed acres, require the persisted `documentsFiled`.
- Acceptance: PP on 50 of 100 acres then day-365 settlement pays one net indemnity and no fraud fine; a voided or cancelled policy posts nothing; a stand elsewhere reduces only overlapping acres.
- Priority: P1 - double payment plus a fine on a lawful claim.

### K3. Digestate nutrient hand-off scales concentration by acreage and credits nitrogen only (1 High; 1 finding)
- Root cause: applied mass is `min(lot.quantity, max(1, round(acres)))` and `nitrogenKgHa = round(appliedKg*0.075)`, labelled kg/ha with no acres-to-hectares conversion; P and K are dropped although the manure writer credits all three.
- Modules/files: `engine/diversified-enterprises.ts#applyDigestate` (:1557-1595); `engine/manure-application.ts` (:500-546); `engine/soil.ts` (:683-692); `catalog/data/products/fertilizer.json`.
- Representative findings: `manure-digester-power-nutrient#F2` - N-only rate grows linearly with field size.
- Fix sketch: persist elemental analysis (kg N/P/K per kg) on the digestate lot; compute each rate as `totalNutrientKg/(acres*0.40468564)`; consume the lot proportionally to nutrients applied; apply the same conversion to residue.
- Acceptance: the same lot mass on 40 ac and 400 ac yields the same kg/ha per nutrient and the sum credited equals the lot analysis; zero mass or an absent lot credits nothing.
- Priority: P1 - economically exploitable and unbounded by field size.

### K4. Biogas settlement is keyed to the digester instance, so retire+rebuild pays twice and duplicates the digestate lot id (1 High; 1 finding)
- Root cause: the once key includes `installedDay`; retirement empties the list so `DIGESTER-<year>-1` is reused with a new installed day, and the second settlement appends a digestate lot with a duplicate id - inventory has no id-uniqueness invariant and consumers adjust/delete all lots with that id.
- Modules/files: `engine/diversified-enterprises.ts#settleBiogasRevenue` (:473-499, :1227-1232, :1302), `#retireDiversifiedEnterprise` (:1369-1509); `registry/diversification.ts#retire_enterprise` (:642-727); `engine/storage-logistics.ts#consumeInventoryQuantity` (:885-931).
- Representative findings: `manure-digester-power-nutrient#F1` - double flat payment and duplicated lot id in one year.
- Fix sketch: key settlement to the farm year (`biogasSettledYears` or ledger once key `biogas-settlement:<yearIndex>`), make digestate ids monotonic (`DIGESTATE-<sequence>`), assert id uniqueness before append, optionally refuse rebuild/retire in a settled year.
- Acceptance: build, settle, retire, rebuild, settle in one year returns `ALREADY_SETTLED` and inventory keeps one lot per settlement; a partial application reduces exactly one lot.
- Priority: P1 - caller-reachable state corruption.

### K5. Yield monitor advertises per-pass observations that do not exist (1 High; 1 finding)
- Root cause: the catalog description promises per-pass yield and stand observations, but no harvest path reads the sensor; its only live effects are generic scouting and strip-trial plot noise.
- Modules/files: `engine/info-sensors.ts` catalog description (:68-69); `harvest.ts`, `harvest-summary.ts`, `crop-completion-harvest.ts`; `registry/info-economy.ts` (:646-655, :946-971); `strip-trials.ts:464`.
- Representative findings: `yield-monitor#YM-01` - advertised observations absent, only trial precision improves.
- Fix sketch: either feed `sensorNoiseMultiplier(...)` into the harvest summary as a bounded noisy estimate with an error band (never the canonical lot yield), or correct the description.
- Acceptance: with a monitor the harvest observation carries a noisy estimate plus band while canonical yield is unchanged; settlement yield is identical with and without it.
- Priority: P1 - advertised capability dead.

### K6. Credit rating never propagates into lending terms (2 Medium, 1 Low; 3 findings across 1 audit)
- Root cause: the operating-line draw checks only the persisted package limit, ceiling and collateral; `lenderStandingBand` maps C/D to STABLE and `LENDER_BAND_TERMS` gives STRONG/STABLE/WATCH identical terms; the distress path rewrites the rating marker inline instead of using `applyCreditRatingEvent`.
- Modules/files: `engine/finance.ts#borrowOperatingLine` (:273-311); `registry/finance.ts` draw (:363-470); `engine/lender.ts#lenderStandingBand` (:1264-1276), `#operatingLineLimit` (:379-404), band terms (:417-425); `engine/credit.ts#applyOverdraftDistress` (:624-631) vs `#applyCreditRatingEvent` (:511-532).
- Representative findings: `collateral-lien-rating-solvency#F2` - draw ignores rating; `#F3` - C/D get A/B terms; `#F4` - inline rating write.
- Fix sketch: one `ratingBandTerms()` authority; feed the remaining band limit into `operatingLineLimit`; refuse D-rated draws with a specific code and enabling tool; call `applyCreditRatingEvent` from distress.
- Acceptance: a B-rated farm draws within its limit; after a default event a C/D draw beyond the reduced ceiling is refused with code and enabler; D gets RESTRICTED limit and spread while A keeps STRONG.
- Priority: P1 - a severe downgrade currently has no effect.

### K7. Margin-call lifecycle is inconsistent between enforcement, readout and clearing (3 Medium, 3 Low; 6 findings across 1 audit)
- Root cause: the cure deadline is day-of-year scoped and overdue is decided by year mismatch; the observe view recomputes the floor from entry price instead of the enforced mark x quantity x rate x standing; a call is never cleared on recovery; deposits have no idempotency key; option margin shares the futures NAV bucket; legacy ornamental expiry removes a position without releasing margin.
- Modules/files: `engine/market-system.ts` (:1247-1256, :1263-1352, :1378-1409, :1486-1490, :2013-2087, :2124-2180); `engine/observe-views.ts` (:983-999); `registry/markets.ts#deposit_futures_margin` (:1356-1385); `engine/scoring.ts:851`.
- Representative findings: `futures-margin-night-call-solvency#F1` - deadline crosses the year boundary; `#F2` - readout floor differs, deadline hidden, wrong enabler; `#F3` - stale call survives recovery; `#F6` - ornamental margin stranded.
- Fix sketch: persist an absolute deadline (`yearIndex*365+day`), use one `futuresMaintenanceFloorCents` in view and enforcement, clear or re-stamp the call on recovery, add a deposit idempotency key, split margin buckets, settle margin on ornamental expiry.
- Acceptance: a day-200 call liquidates at Night of day 203; a day-364 call is curable through day 2; view floor and risk equal enforcement; recovery then breach gets a fresh 3-day call; a replayed deposit posts once.
- Priority: P1 - a stale deadline can liquidate immediately and the readout can show false risk.

### K8. `buy_sensor` `quantity > 1` bypasses the duplicate guard (4 Medium; 4 findings across 4 audits)
- Root cause: `duplicateActiveSensor` runs once before the loop that installs `quantity` records, so identical devices stack; the noise consumers then disagree (irrigation multiplies every probe to the 0.15 floor, scouting dedupes by id+field).
- Modules/files: `registry/info-economy.ts` (:296-303, :330-343, :369-376); `engine/sensor-irrigation.ts` (:167-192); `engine/info-sensors.ts#sensorNoiseMultiplier` (:185-205).
- Representative findings: `market-data-terminal#MT-03` - quantity bypass; `rain-gauge#RG-04` - same; `yield-monitor#YM-03` - same; `soil-moisture-probe#SMP-03` - 0.62^10 floor.
- Fix sketch: run the duplicate check per unit against the growing array (or cap field devices at one per call) and dedupe identically in both noise consumers.
- Acceptance: `quantity: 10` on one field is refused or reduced; ten probes on ten fields each count once; cash and sensor slots move at most per accepted unit.
- Priority: P1 - spends cash and slots for no precision, and can floor irrigation noise.

### K9. `MAX_SENSORS` is a lifetime cap over unpruned expired records (3 Medium, 1 Low; 4 findings across 4 audits)
- Root cause: the cap counts `info.sensors` including lifetime-expired entries; nothing prunes records and no sensor disposal tool exists.
- Modules/files: `registry/info-economy.ts#MAX_SENSORS` (:111, :344-350); `engine/info-sensors.ts#activeSensors` (:156-169); `automation-assets.ts` (`sellAutomationAsset` is automation-only).
- Representative findings: `market-data-terminal#MT-02`, `rain-gauge#RG-03`, `yield-monitor#YM-04`, `soil-moisture-probe#SMP-04` - expired hardware permanently consumes the cap.
- Fix sketch: count `activeSensors(...)` for the cap, prune expired records in a Night pass, optionally add a disposal action.
- Acceptance: 40 expired sensors allow a new purchase; 40 active sensors still return `LIMIT_REACHED` with unchanged state.
- Priority: P2 - long-run sensor-market lockout.

### K10. Bundled sensor catalog disagrees with `SENSOR_CATALOG` in price, scope and content (3 Medium; 3 findings across 3 audits)
- Root cause: `catalog/data/sensors/sensors.json` is exported publicly but maintained separately from the debited authority; rows are missing and prices/coverage differ (e.g. yield monitor 220,000c vs 42,000c, weather 180,000c vs 65,000c).
- Modules/files: `catalog/data/sensors/sensors.json`; `public/catalog.ts:133`; `engine/info-sensors.ts#SENSOR_CATALOG` (:34-95).
- Representative findings: `rain-gauge#RG-06` - catalogs disagree; `market-data-terminal#MT-04` - terminal omitted, prices differ; `yield-monitor#YM-05` - price and coverage differ.
- Fix sketch: regenerate the bundled JSON from `SENSOR_CATALOG` or label it non-settlement reference data; add a test asserting every engine id exists with equal price and coverage.
- Acceptance: every engine catalog id is present with equal `cost_cents`; invalid bundled rows still fail `parseSensorCatalog`.
- Priority: P2 - public data misstates the hardware market.

### K11. One derived multiplier or credit, multiple disagreeing authorities (3 Medium; 3 findings across 3 audits)
- Root cause: sensor focus membership and soil-test freshness are each computed in several places - `sensorKindsForFocus` includes `field_sensor` for moisture while `scout_field_visit` excludes it, `toSensorState` aliases `rain_gauge` to `soil_moisture`, and the order path always decays nitrate credit while advice and settlement skip decay on bare fields.
- Modules/files: `engine/info-sensors.ts#sensorKindsForFocus` (:209-211); `registry/info-economy.ts` (:648-652); `engine/info-records.ts#toSensorState` (:36-38); `engine/sensor-irrigation.ts#moistureNoiseMultiplier` (:171-176); `engine/soil-test.ts#soilTestNitrateCredit` (:514-549); `registry/observe.ts` (:760-773); `registry-work-orders.ts` (:1449-1464); `registry/field-work.ts` (:1267-1281).
- Representative findings: `rain-gauge#RG-01` - moisture scope has three authorities; `yield-monitor#YM-02` - same root; `soil-test-nitrate-credit-recommendation#F2` - three freshness computations.
- Fix sketch: export one function per derived value (`sensorKindsForFocus`, `effectiveSoilTestNitrateCredit(record, clock, {growing})`) and call it from every consumer.
- Acceptance: for a fixed test and clock, advice credit, order credit and settled amount agree within rounding; one gauge yields the same moisture multiplier in scouting and irrigation.
- Priority: P2 - agent sees a credit or band the enforcement path does not honour.

### K12. Farm-wide sensors are silently demoted by an optional field id (2 Medium; 2 findings across 2 audits)
- Root cause: `buy_sensor` accepts and persists `fieldId` for devices whose `coverageAcres` is null; farm-wide consumers skip any record with a non-null fieldId, and `duplicateActiveSensor` then blocks replacement for the device lifetime.
- Modules/files: `registry/info-economy.ts` (:304-343); `engine/info-sensors.ts` (:117-127, :180, :193-201, :234-247).
- Representative findings: `farm-weather-station#WST-01` - 65,000c station improves nothing; `market-data-terminal#MT-01` - 12,000c terminal dead and replacement blocked 1,825 days.
- Fix sketch: reject or ignore `fieldId` when `coverageAcres === null`, normalise installed records to `fieldId: null`, and refine duplicate matching for farm-wide records.
- Acceptance: buying the station with a field id still yields a farm-wide record and multiplier < 1; a field-bound probe bought with a field id stays field-bound; a second terminal still returns `DUPLICATE_SENSOR`.
- Priority: P1 - the purchase delivers nothing and cannot be corrected.

### K13. Drift accrues at Night but never reaches the band, and recalibration is unregistered (2 Medium; 2 findings across 2 audits)
- Root cause: drift is stamped nightly on `state.sensors` and the notice names `recalibrate_sensor`, but the band reads install-time noise/accuracy and no such tool is registered; `recalibrateSensor`/`sensorRecalibrationAction` have no caller.
- Modules/files: `engine/sensor-irrigation.ts` (:83-86, :96-150, :162-196, :286-340, :371-395); `engine/info-sensors.ts` (:185-201); `engine/machinery-system.ts:690`.
- Representative findings: `farm-weather-station#WST-02` - drift unreachable, recovery tool absent; `soil-moisture-probe#SMP-02` - same.
- Fix sketch: fold drift into the effective noise (`published*(1+drift*k)` clamped) and register a priced `recalibrate_sensor` tool calling `sensorRecalibrationAction`.
- Acceptance: after drift the band widens and after recalibration it narrows with cash down 3,500c once; a fresh sensor keeps the published band and zero drift.
- Priority: P1 - unrecoverable hidden state plus a dead advertised recovery.

### K14. Field mutations without work order, operator or labour cost (2 Medium; 2 findings across 2 audits)
- Root cause: `apply_digestate` writes soil directly and `soil_test` sampling accepts no worker, so neither books capacity, hours, wage or fuel; digestate also skips the manure winter/setback gates.
- Modules/files: `registry/diversification.ts#apply_digestate` (:382-421); `engine/diversified-enterprises.ts` (:1513-1625); `registry/field-work.ts#soil_test` (:1166-1236); `engine/manure-application.ts` (:135-195); `registry-work-order-lime.ts#createLimeWorkOrder`.
- Representative findings: `manure-digester-power-nutrient#F3` - no work order/operator/capacity and no winter gates; `soil-test-nitrate-credit-recommendation#F3` - sampling labour optional.
- Fix sketch: require a spreader-gated work order (or book contractor/operator capacity and charge labour/fuel) before `applyNutrients`; reuse the manure setback/winter helper; require an operator or owner hours for sampling.
- Acceptance: application without spreader/operator is refused with a code and enabler; a banned winter window is refused without a variance; `soil_test` without an operator is refused; a bound worker is charged and an over-cap worker still hits `OPERATOR_EXHAUSTED`.
- Priority: P1 - free daily field mutations.

### K15. Soil-test nitrate credit is applied twice (1 Medium, 1 Low; 2 findings across 1 audit)
- Root cause: Night settlement tops the sampled pool back to the measured stock while the recommendation subtracts the same measurement, so it both lowers the N rate and restores the pool; the immediate-credit branch in `soil_test` persists no `nitrateCreditSettlement` marker.
- Modules/files: `engine/soil-test.ts` (:490-570, :790-793); `engine/soil.ts#applyNutrientFlux` (:747-788); `engine/nutrient-recommendations.ts` (:608, :629-635); `registry/field-work.ts` (:1263-1312).
- Representative findings: `soil-test-nitrate-credit-recommendation#F1` - measured nitrate double-used; `#F6` - latent second mutation without marker.
- Fix sketch: stop writing the measured nitrate into the pool (or settle only measured minus the modelled baseline), make recommendation and settlement share one function, delete the immediate credit or stamp the marker.
- Acceptance: after settlement `nitrateNitrogenKgHa` is unchanged or rises at most by modelled mineralisation; a second test on an unchanged field settles nothing; a replay is a no-op.
- Priority: P1 - repeated testing accumulates injected N.

### K16. Sensor expiry is not carried into the advice band or readouts (1 Medium, 2 Low; 3 findings across 3 audits)
- Root cause: the `SensorState` mirror has no expiry and never clears `active`, so irrigation keeps counting expired probes and stations after NAV writes them off; `get_sensors` residual prices expired records at catalog cost.
- Modules/files: `engine/sensor-irrigation.ts` (:162-196); `engine/state/sensing-state.ts` (:17-43); `registry/info-records.ts` (:28-51); `registry/info-economy.ts` (:425-437); `engine/scoring.ts` (:385-405).
- Representative findings: `soil-moisture-probe#SMP-01` - expired probe keeps 0.62 forever; `farm-weather-station#WST-03` - same root; `farm-weather-station#WST-04` - expired station still 65,000c residual.
- Fix sketch: stamp expiry on the mirror (or deactivate in a Night pass), filter by it in `moistureNoiseMultiplier`, and reuse the NAV residual in the readout.
- Acceptance: an expired probe no longer changes advice and reports 0 residual; an unexpired probe still yields 0.62.
- Priority: P1 - free sensor benefit after the asset is off the books.

### K17. Tool metadata and readouts drift from the implementation (1 Medium, 8 Low; 9 findings across 6 audits)
- Root cause: descriptions promise outputs the handler never returns, a multiplier key is emitted under the wrong label for every topic, documentation cites the wrong symbol, status tools name the wrong enabler or an unenforced due day, and residual valuation uses a kind table instead of the stored cost.
- Modules/files: `registry/info-economy.ts` (:418-445); `registry/info-value.ts` (:46-56); `engine/info-advice.ts` (:543-549, :773); `engine/yield.ts` (:16-33); `engine/crop-nutrients.ts` (:300-314); `registry/diversification.ts` (:505-543); `engine/info-sensors.ts#sensorResidualCents` (:255-262); `engine/scoring.ts` (:385-407).
- Representative findings: `rain-gauge#RG-02` - per-focus multiplier promised but absent; `market-data-terminal#MT-07` - market key published for every topic; `soil-test-nitrate-credit-recommendation#F5` - seam doc cites `yieldPotential`; `manure-digester-power-nutrient#F5` - wrong enabler and advisory due day.
- Fix sketch: emit the promised fields or narrow descriptions, rename the multiplier key, cite real symbols, branch status enablers on gate/installed/settled state, and value residual from the installed record's `costCents`. Also covers `rain-gauge#RG-07` (list_sensors fields), `yield-monitor#YM-09` (kind fallback underpricing) and the boundary-alias rejections `market-data-terminal#MT-08`/`rain-gauge#RG-05`/`yield-monitor#YM-06` (handlers read `sensor`/`sensor_id` but `TOOL_ARG_ALIASES` has no sensor entry).
- Acceptance: `get_sensors` returns per-focus multipliers <= 1 matching installed sensors; a price read reports 0.7 under its own key; post-settlement status points at a next-year enabler; a monitor with an unknown catalog id is valued at its stored cost.
- Priority: P2.

### K18. Economic value of sensor and subscription purchases is not demonstrated (4 Low; 4 findings across 4 audits)
- Root cause: the forced sensor haircut (0.5) means an immediate forced-NAV loss at purchase and no committed fixed-seed artifact shows a payback; `advisory_desk`'s fee waiver covers only zero-cost sources.
- Modules/files: `engine/scoring.ts` (:385-407, :918-940, :1097); `engine/info-subscriptions.ts` (:72-84); `engine/info-network.ts` (:95-114).
- Representative findings: `market-data-terminal#MT-09` - economics undemonstrated; `rain-gauge#RG-10` - same; `yield-monitor#YM-10` - same; `prepaid-subscriptions#PS-05` - waiver vacuous.
- Fix sketch: a fixed-seed treatment-vs-control artifact per device, or price a genuinely covered source so the waiver is real; otherwise state fidelity-only value in the description.
- Acceptance: a same-seed run with the device shows a better decision or profit; a run with no relevant activity shows identical profit.
- Priority: P2 - evidence gap, no code defect.

### K19. `info.sensors` is outside invariant coverage (3 Low; 3 findings across 3 audits)
- Root cause: `assertInfoNetworkExtendedState` validates subscriptions and advice reads only, while `assertSensors` covers `state.sensors` only.
- Modules/files: `engine/state/invariants-sensing-marketing-water.ts` (:84-126, :579-620).
- Representative findings: `market-data-terminal#MT-05`, `rain-gauge#RG-09`, `yield-monitor#YM-07` - no validation of `info.sensors`.
- Fix sketch: validate `info.sensors` (bounded array, unique ids, known sensorId, valid dates) in the network invariant.
- Acceptance: a duplicate `info.sensors` id fails fast; a valid install passes both invariants.
- Priority: P2.

### K20. Owner hours vanish without a wellbeing record (3 Low; 3 findings across 3 audits)
- Root cause: `addOwnerHours` returns the state unchanged when `extendedSystems.wellbeing` is missing, but the handler still reports the hours.
- Modules/files: `engine/info-common.ts#addOwnerHours` (:39-51); `registry/info-economy.ts:402`.
- Representative findings: `market-data-terminal#MT-06`, `rain-gauge#RG-08`, `yield-monitor#YM-08` - hours reported but not recorded.
- Fix sketch: create the wellbeing record when absent, or return `NO_OPERATOR` when the labour ledger cannot be updated.
- Acceptance: a save without wellbeing records `workedHoursToday`; the 16-hour cap still returns `NO_OPERATOR`.
- Priority: P2.

### K21. Biogas settlement postings overstate the result and ignore cash (3 Low; 3 findings across 1 audit)
- Root cause: the handler overwrites the engine's net revenue with gross and presents the coproduct as a gain; digestate/handling postings credit cash without a funds check; the advertised NAV delta omits the digestate cost and any horizon label.
- Modules/files: `registry/diversification.ts` (:362-379); `engine/diversified-enterprises.ts` (:1035-1043, :1090, :1200, :1273-1305); `engine/observe-views.ts` (:1347-1356).
- Representative findings: `manure-digester-power-nutrient#F4` - gross overwrite; `#F7` - unchecked cash credits; `#F8` - horizon-ambiguous NAV delta.
- Fix sketch: publish gross and net explicitly, guard coproduct postings on available cash with a refusal and enabler, and label or subtract the digestate cost in the NAV delta.
- Acceptance: reported net equals cash delta plus digestate value; insufficient cash refuses without altering cash; `navDeltaCents` equals `computeNav(after)-computeNav(before)` for the stated horizon.
- Priority: P2.

### K22. Subscription records, limits and expiry tooling drift from the catalog (5 Low; 5 findings across 1 audit)
- Root cause: the invariant bounds fields but never compares them with `SUBSCRIPTION_CATALOG`; `noiseMultiplier` passes Ajv but is undeclared, so `unsupportedToolArgs` never sees it; `MAX_SUBSCRIPTIONS = 12` can never bind and conflicts with the invariant cap.
- Modules/files: `engine/state/invariants-community.ts#assertSubscriptions` (:281-320); `registry/info-economy.ts` (:112, :461-505, :544, :565-573); `engine/info-subscriptions.ts` (:108-112); `engine/observe-alerts.ts`; `runner/tool-validation.ts#unsupportedToolArgs` (:157-183); `input-schema-fallbacks.ts`.
- Representative findings: `prepaid-subscriptions#PS-02` - invariant does not pin terms; `#PS-03` - `noiseMultiplier` accepted and ignored; `#PS-04` - dead capacity constant; `#PS-06` - result and record expiry differ by one day.
- Fix sketch: compare each record's cost, multiplier, lag and covered sources with `subscriptionDefinition`, reject undeclared-but-known keys, derive both caps from `SUBSCRIPTION_CATALOG.length`, and echo the record expiry in `subscribe` (also list expired/expiring feeds with the `subscribe` enabler - `#PS-01`).
- Acceptance: a forged `noiseMultiplier: 0.01` fails the invariant; `subscribe` with `noiseMultiplier` is rejected; handler and invariant share one limit; the purchase result expiry equals `get_subscriptions` and the last-active day still gets the benefit.
- Priority: P2.

### K23. Cash is updated from the previous field instead of the ledger (2 Low; 2 findings across 2 audits)
- Root cause: after a balanced ledger post, handlers set `cashCents = state.finance.cashCents - cost` instead of `accountBalanceCents(ledger, 'cash')`, carrying any pre-existing drift.
- Modules/files: `registry/field-work.ts` (:1242-1256, :1284); `engine/water-rights.ts` (:2017-2034).
- Representative findings: `soil-test-nitrate-credit-recommendation#F4` - soil-test fee; `soil-moisture-probe#SMP-05` - irrigation cost.
- Fix sketch: read cash from the posted ledger in both handlers.
- Acceptance: after the action `finance.cashCents` equals the ledger cash balance; a zero-cost pass posts nothing and leaves cash unchanged.
- Priority: P2.

## Cross-cutting root causes
- Shared sensor owner - `info-economy.ts`, `info-sensors.ts`, `info-records.ts`, `info-common.ts`, `catalog/data/sensors`: K8-K17, K19-K20 (plus subscription drift K22); auditors explicitly note MT/RG/YM findings as one root cause.
- Parallel settlement paths instead of one shared gate - K1 (outlets), K2 (PP vs crop loss), K11 (authorities), K7 (view vs enforcement).
- One derived value computed in several places - K11, K6 (rating to terms), K7 (maintenance floor).
- Expiry and lifetime not propagated from the asset record to mirrors and readouts - K9, K16, K22.
- Boundary declarations do not match handler capabilities - K17, K22.
- Ledger bypassed as the cash source of truth - K23.

## Backlog overlap hints
- Sensor hardware catalog and pricing - likely overlaps CORE_BACKLOG modules: sensor-content; market-prices-premiums.
- Futures/options margin and market data - likely overlaps CORE_BACKLOG modules: market-prices-premiums.
- Insurance, credit rating and lender terms - likely overlaps CORE_BACKLOG modules: finance-rates.
- Grain grading, drying and dockage - likely overlaps CORE_BACKLOG modules: grading-tables.
- Field-operation capacity and work orders - likely overlaps CORE_BACKLOG modules: machine-capacities.

## Context notes
- Richest audits: manure-digester-power-nutrient (8 findings), rain-gauge and yield-monitor (10 each), market-data-terminal (9).
- All 74 findings are source-verified; none is runtime-probed. Exploit magnitudes (0.62^10 floor, double biogas payment, 12 kg/ha at 160 ac) are code-path claims, not measured runs.
- Explicit cross-audit shared roots: MT-02..MT-06/MT-08 ~ RG-03/04/05/06/08/09 ~ YM-03..YM-08; WST-03 shares SMP-01; MT-04 shares RG-06.
- Stale claims already resolved: manure F8 notes the SM-03 decommission-liability omission is fixed (digestate-cost omission remains). Legacy/latent only: futures F6 (ornamental positions unreachable from current tools), soil F6 (immediate-credit branch dead today), insurance F3 (latent caller attestation).
- Owner decisions needed: drying-fee credit policy (K1), authority of the bundled catalog (K10), digestate elemental analysis (K3), margin bucket naming (K7), subscription pricing or evidence artifacts (K18).
- Format inconsistency: sensor and information audits state counts in prose while seam audits use a "Counts:" line; totals above are aggregated from individual finding labels. Paths also vary between `catalog/data/...` and `src/farmbench/catalog/data/...` across reports.
