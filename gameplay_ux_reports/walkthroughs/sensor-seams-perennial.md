# Sensor, seam, perennial, competitor, energy and processing reports - verification walkthrough

> Verification of the acceptance criteria in 32 `gameplay_ux_reports/plan-prompt/` reports (6 sensor, 6 seam, 5 perennial, 4 competitor, 4 energy, 7 processing) against the current Guided Farm UI, server projections and engine tests. Evidence is cited by file and, where possible, symbol. `met` needs concrete evidence; `partial` names what exists and what is missing; `unmet` means nothing exists. Verification was read-only (no tsc, astro check, bun test or build).

Shared surfaces referenced below: `src/_astro/src/components/game/action-dialog.tsx` (ActionDialog: Details -> Review -> preview -> confirm), `src/farmbench/tools/dry-run.ts` (invokeDryRun, withDryRun; only `DRY_RUN_DOMAINS` in `src/farmbench/tools/registry.ts` get a preview), `src/_astro/src/components/game/journal-panel.tsx` (JournalPanel: turns, inbox, alerts, deadlines), `src/_astro/src/components/game/office-dialog.tsx` (OfficeDialog desks), `src/_astro/src/components/game/info-desk.tsx` (InfoDesk), `src/_astro/src/components/game/perennial-desk.tsx` (PerennialDesk), `src/_astro/src/components/game/neighbours-desk.tsx` (NeighboursDesk), `src/_astro/src/components/game/processing-desk.tsx` (ProcessingDesk) with `processing-batch-wizard.tsx` (ProcessingBatchWizard), `src/_astro/src/components/game/integrity-desk.tsx` (IntegrityDesk), `src/_astro/src/components/game/water-desk.tsx` (WaterDesk), `src/_astro/src/components/game/settlement-desk.tsx` (SettlementDesk), `src/_astro/src/game/action-catalog.ts` (DEFINITIONS; every specialist tool also appears as a generic button), `src/_astro/src/game/entity-options.ts` (buildEntityOptions), `src/_elysia/app/src/protocol.ts` (TurnContext) and the registries under `src/farmbench/tools/registry/`.

Recurring projection gap cited below: action forms get select options only for the entities in `buildEntityOptions` (fields, herds, work orders, machines, workers, housings, crops, products, and record kinds). Sensor ids, subscription ids, processing line kinds and inventory lot ids are therefore free-text inputs, so the student must know engine vocabulary.

## sensor-01-soil-moisture-probe.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Buy, install and read a probe without JSON or tool names | partial | `info-desk.tsx#InfoDesk` lists installed devices, coverage and read bands and offers sensor quick actions; `entity-options.ts#buildEntityOptions` has no sensorId options, so the catalog id must be typed in the generic `buy_sensor` form |
| 2 | Accuracy shown as an error band, not false precision | partial | `sensor-plan.ts#readBands` shows a low/high band and status and `info-desk.tsx#InfoDesk` shows `± errorBand` on advice reads; the probe's own accuracy is only a bare `noiseMultiplier` from `info-sensors.ts#SENSOR_CATALOG` |
| 3 | Duplicate install refused without taking cash | met | `info-economy.ts#buy_sensor` checks `duplicateActiveSensor` before `payCash`; `tests/duplicate-installs.test.ts` asserts `DUPLICATE_SENSOR` with unchanged cash, sensor count and owner hours |
| 4 | Advice gives a mm target and names every failed gate | partial | `sensor-irrigation.ts#sensorIrrigationAdvice` returns `advisedMm` and `uncappedDeficitMm`; `schedule_irrigation` reports only the first failure from `assertIrrigationOrderGates`, and no desk shows the advice before submission |
| 5 | Irrigation water and energy post once and appear in the journal | met | `water-rights.ts#applyIrrigateCompletion` posts utilities/cash on the single work-order completion and records the irrigation event; `journal-panel.tsx#JournalPanel` lists the result |
| 6 | Probe persists across the year boundary and NAV counts it once | met | `info-sensors.ts#activeSensors` keeps year/day expiry; `scoring.ts#sensorCapitalCents` values each active sensor once and `sensorResidualCents` is only the unknown-kind fallback |
| 7 | Expired or missing probe falls back to the default band and says so | partial | `sensor-irrigation.ts#moistureNoiseMultiplier` falls back to multiplier 1 (`BASE_MOISTURE_ERROR_MM`) and `get_sensors` lists expired records; no message says the default band is in use |
Notes: Purchase, duplicate protection and NAV are real; the band/advice presentation and the guided buy flow are still tool-shaped.

## sensor-02-farm-weather-station.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Buy and install a farm-wide station without picking a field | partial | `info-economy.ts#buy_sensor` accepts no fieldId for `coverageAcres: null`; the sensor id is still typed and no shop card offers it |
| 2 | Tightened band and station-backed label on affected reads | partial | `info-advice.ts` applies `weatherSensorMultiplier` and returns `errorBandBeforeSensor`, `errorBandAfterSensor` and `observationFidelity`; there is no station-backed label and `info-desk.tsx#InfoDesk` does not render those fields |
| 3 | At least one real decision visibly changes | partial | Weather advice noise and lag feed `get_advice`; no test or UI shows a changed work window, timing or audit decision |
| 4 | Duplicate purchase refused without taking cash | met | `tests/duplicate-installs.test.ts` 'a farm-wide sensor cannot be installed twice regardless of field argument' |
| 5 | Station persists across the year boundary and NAV counts it once | met | `info-sensors.ts#activeSensors`; `scoring.ts#sensorCapitalCents` |
| 6 | The forecast never exposes hidden weather truth | met | `info-network.ts#adviceObservation` returns a noisy value and a coarse band, never truth; `sensor-plan.ts#forecastSkill` shows only counts and mean error |
Notes: Farm-wide scope and duplicate protection exist; the fidelity change is published in tool data but invisible in the desk.

## sensor-03-rain-gauge.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Buy, install and use a gauge without JSON or tool names | partial | `info-desk.tsx#InfoDesk` shows the gauge once installed; buying is the generic `buy_sensor` form with a typed sensor id |
| 2 | Scope is explicit: scouting covered, moisture and forecast not | partial | `info-sensors.ts#sensorKindsForFocus` gives field_sensor to pest/weed/stand/moisture scouting and nothing to forecasts, but no surface states the scope |
| 3 | Duplicate or unbound install refused without taking cash | met | `info-economy.ts#buy_sensor` rejects a missing field for a field device and `duplicateActiveSensor` for repeats before `payCash`; `tests/duplicate-installs.test.ts` |
| 4 | A reading improves at least one scouting or intervention decision | met | `sensorNoiseMultiplier` feeds `createScoutingRecord` in `scout_field_visit`, whose noise multiplier feeds the pest treatment threshold (`pestTreatmentDecision`) |
| 5 | Purchase posts once, persists and NAV counts it once | met | `info-economy.ts#buy_sensor` posts `payCash` once; `info-sensors.ts#activeSensors`; `scoring.ts#sensorCapitalCents` |
| 6 | The gauge never publishes hidden field truth | met | `scouting.ts#createScoutingRecord` applies the noise multiplier and `info-network.ts#adviceObservation` never returns truth |
Notes: Scope and the improved-decision story are engine-side only; the desk does not explain what the gauge covers.

## sensor-04-yield-monitor.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Buy, install and read a monitor without JSON or tool names | partial | `info-desk.tsx#InfoDesk` record details and My sensors table; buying needs a typed catalog id |
| 2 | Yield is always an estimate with a band; truth never shown | partial | `sensor-plan.ts#stripTrial` shows interval and confidence and `info-network.ts#adviceObservation` shows a coarse band; the monitor's own yield read has no labelled band |
| 3 | Duplicate or unbound install refused without taking cash | met | `info-economy.ts#buy_sensor`; `tests/duplicate-installs.test.ts` |
| 4 | The estimate changes a real variety, strip-trial or harvest decision | met | `info-economy.ts#run_strip_trial` multiplies the trial noise by `sensorNoiseMultiplier(['field_sensor'])` and `stripTrialEstimate` publishes the interval |
| 5 | Purchase posts once, persists and NAV counts it once | met | `payCash` once; `info-sensors.ts#activeSensors`; `scoring.ts#sensorCapitalCents` |
| 6 | The canonical yield record is unaffected by the device | met | The multiplier is wired only into scouting, trial and advice in `info-economy.ts`; `crop-completion.ts#applyHarvestCompletion` takes no sensor input |
Notes: The monitor improves trial precision, but its band is only visible through the strip-trial projection.

## sensor-05-market-data-terminal.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Buy and install a farm-wide terminal without picking a field | partial | `info-economy.ts#buy_sensor` allows a farm-wide record; the id is typed and there is no shop card |
| 2 | Covered reads show a tighter band and terminal-backed label; uncovered do not | partial | `info-advice.ts` uses `marketSensorMultiplier` for price reads and returns before/after bands; no terminal-backed label is rendered in `info-desk.tsx#InfoDesk` or `market-depth.tsx` |
| 3 | Sale preview shows the capped advice shift and an advice-not-price disclaimer | partial | `market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS` caps the shift and `market-depth.tsx` shows `± errorBand` with an 'estimate' tag; `settlement-desk.tsx` and `grain-sale-wizard.tsx` show neither the shift nor a disclaimer |
| 4 | The terminal changes a timing decision and the active feed is observable | partial | Active subscriptions are listed in `info-desk.tsx#InfoDesk`, but no evidence shows a changed timing decision and the terminal multiplier is not displayed |
| 5 | Duplicate purchase refused without taking cash | met | `info-economy.ts#buy_sensor`; `tests/duplicate-installs.test.ts` |
| 6 | Persists, NAV counts it once, never becomes a price authority | met | `scoring.ts#sensorCapitalCents`; `market-advice.ts` caps the advice shift, so the terminal cannot set a sale price |
Notes: Fidelity plumbing exists in the engine, but the sale preview and the terminal-backed labelling are missing.

## sensor-06-prepaid-subscription-feeds.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Compare four feeds, buy one and see its effect on a read | partial | `info-subscriptions.ts#SUBSCRIPTION_CATALOG` is published by `get_subscriptions`; `info-desk.tsx#InfoDesk` lists only owned records and the subscribe form's `subscriptionId` is free text with no options |
| 2 | Coverage is source-scoped: covered reads improve, uncovered do not | met | `info-subscriptions.ts#adviceSubscriptionMultiplier` and `coveredNoiseMultiplier`; `tests/unit/engine/enh-slice-23b.test.ts` |
| 3 | Duplicate active feed refused without a second charge | met | `info-economy.ts#subscribe` checks `hasActiveSubscription` before `payCash` |
| 4 | 365-day term and expiry visible; benefit stops with a renewal action | partial | `info-desk.tsx#InfoDesk` shows term, expiry day and days left with an expiring banner, and `info-subscriptions.ts#activeSubscriptions` stops at expiry (`tests/unit/engine/enh-slice-23b.test.ts`); renewal is only a text hint, not an action |
| 5 | A prepaid term cannot be reused in a second season | partial | `createActiveSubscription` expires 365 calendar days after purchase and `hasActiveSubscription` blocks a second buy while active; nothing binds a term to a season, so a mid-year purchase spans two crop years |
| 6 | A feed never discloses hidden truth, only fee, lag and band change | met | `info-network.ts#adviceObservation` publishes a coarse band; `info-subscriptions.ts#advisedVisitCostCents` and `advisedLagDays` change only fee and lag |
| 7 | Purchase posts once and the record persists across the year boundary | met | `info-economy.ts#subscribe` posts once; `info-subscriptions.ts#activeSubscriptions` is year-index aware (expiry test in enh-slice-23b) |
Notes: Source-scoped fidelity, expiry and duplicate protection are solid; feed comparison and a renewal action are missing from the desk.

## seams-03-manure-digester-power-nutrient.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Build a digester, see the annual payment, spread digestate without JSON | partial | `action-catalog.ts#DEFINITIONS` has the digester action; `settle_biogas_revenue` and `apply_digestate` exist only as specialist tools; `get_enterprise_status` publishes annual revenue and digestate lots |
| 2 | Herd minimum shown before the build and the gap actionable | partial | `diversified-enterprises.ts#buildDigester` returns requiredHead, currentHead and enablingTool on refusal, and `get_enterprise_status` publishes herdHead/requiredHead/gateMet; the action dialog does not show it before pressing build |
| 3 | Only one digester and capital charged once | met | `buildDigester` refuses `ALREADY_BUILT` and once-keys the ledger; `tests/energy-settlement.test.ts` 'build stamps ... and the invariant accepts it' |
| 4 | Biogas payment posts once per year and a second settlement is refused | met | `settleBiogasRevenue` returns `ALREADY_SETTLED`; `tests/unit/engine/enh-energy-lifecycle.test.ts` replays the settlement |
| 5 | Digestate is inventory, counted in NAV once, cannot be relabelled as grain | met | The engine sets `DIGESTATE_PRODUCT_ID` and books it to inventory; only `applyDigestate` consumes it; `tests/energy-settlement.test.ts` digestate cost basis |
| 6 | Spreading applies N/P/K through the normal nutrient system with no double credit | met | `applyDigestate` routes into the soil nutrient path; `tests/unit/engine/diversified-enterprises.test.ts` 'digester is scale-gated, settles revenue and returns digestate N' |
| 7 | Power export blocked while pledged and release one click away | unmet | `power-system.ts#settlePowerExport` has no lien/pledge check and no release path; liens are only surfaced in `finance-desk.tsx` and `integrity-desk.tsx` |
| 8 | The whole chain repeats in a second year without double counting | met | Annual settlement once keys plus per-season digestate records; `tests/unit/engine/enh-energy-lifecycle.test.ts` |
Notes: The digester chain is well covered in the engine, but the pledging seam for power proceeds is absent and the desk story is thin.

## seams-04-soil-test-nitrate-credit-recommendation.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Sample a field, read the result, create a fertilizer order without JSON | partial | `soil_test` and `fertilise_field` are catalog actions (`action-catalog.ts#DEFINITIONS`), but results are read through the `get_soil_report` specialist tool or inbox prose and no recommendation or credit line is shown |
| 2 | Nitrate credit comes from the measured result and freshness is visible | partial | `soil-test.ts#soilTestNitrateCredit` derives the credit from measured composites and a freshnessFactor; `field-work.ts#soil_test` returns `appliedNitrateCreditKgHa` but no freshness display |
| 3 | The recommendation subtracts the same credit the field shows | partial | `nutrient-recommendations.ts#cornNitrogenRecommendation` nets `soilNitrateLbNPerAcre`; the field card shows the soil nitrogen pool, not that credit, and registry-work-orders derives the credit separately |
| 4 | The credit settles once per season and a second attempt is refused with an explanation | partial | Each test id applies once (`tests/unit/engine/enh-nitrate-credit.test.ts` 'two filed tests settle to one bounded pool'); a second test is not refused, it tops the pool up |
| 5 | A voided or stale result fails closed and suggests resampling | partial | `soilTestNitrateCredit` returns null for invalidated analytes; no stale cutoff or resample suggestion reaches the player |
| 6 | The fertilizer order debits inventory and cash once | met | `crop-completion.ts#applyFertilizerWorkOrder` is the single completion path for a fertilizer work order |
| 7 | Harvest quality visibly connects to the net credited nitrogen | met | Nitrogen sufficiency feeds harvest quality in `crop-quality.ts`; `tests/crop-harvest-quality.test.ts` |
| 8 | The test record survives the tick and year boundary and is inspectable | met | Soil tests persist on the field with dated `availableAt`; `soil-test.ts#filedSoilTestForYear` reads across years and `get_soil_report` inspects them |
Notes: The credit is measured and applied safely, but the student cannot see the credit, its freshness or the recommendation that used it.

## seams-05-storage-drying-sale-grade-single-gate.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Dry a wet lot and sell it at the improved grade without JSON | partial | `storage.ts#manage_storage` handles drying and `settle_elevator` handles the sale, but `lot_id` is a typed text input (`entity-options.ts#buildEntityOptions` has no lot options) |
| 2 | Every sale outlet shows the same persisted grade and moisture | partial | Sale paths derive grade from lot state (`market-channels.ts` gradeOf), but no shared badge exists in `settlement-desk.tsx` or `storage-desk.tsx` |
| 3 | A heating lot is blocked everywhere with the same reason and fix | partial | `lotConsumptionBlock` and moisture gates refuse across outlets; the reason appears only as a journal error and `storage-desk.tsx` flags a held lot without a cross-outlet banner |
| 4 | Drying previews fuel, time and cost, and charges once | partial | `manage_storage` returns `dryingCostCents`, `dryingHours` and a catalog fuel rate on the estimate; no once-key evidence and the dialog shows only changed sections |
| 5 | Mixing previews blended moisture before committing | partial | `storage-logistics.ts#binMixingDecision` returns spread and detail and `storage.ts#manage_storage` refuses wet-into-dry; there is no blended-moisture preview before commit |
| 6 | A sample or low-grade lot cannot be relabelled to a better price | met | Grade is state-derived and caller grade/price args are ignored on sale (`market-channels.ts`); `tests/unit/engine/enh-price-authority.test.ts` |
| 7 | The settlement ticket itemises how the net price was reached | partial | `logistics.ts#settle_elevator` returns drying, shrink, grade and mycotoxin dockage and `settlement-desk.tsx#SettlementDesk` shows tickets; no net-price itemisation with the persisted grade |
| 8 | Lot value, drying cost and NAV reconcile and survive the year boundary | partial | NAV reads inventory lot values (`scoring.ts`) and drying cost posts to the ledger; no reconciliation surface and no year-boundary test for this chain |
Notes: The single grade gate is enforced in the engine, but the shared badge, mixing preview and reconciliation are missing.

## seams-08-crop-insurance-evidence-indemnity.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Report a loss, file documents and see readiness without JSON | partial | `report_crop_loss`, `file_disaster_aid_documents` and `claim_non_crop_loss` are catalog actions; readiness is not projected and `integrity-desk.tsx#IntegrityDesk` shows only policy rows |
| 2 | APH, coverage and premium come from the policy, not entered in the claim | partial | `integrity-plan.ts#insuranceAph` reads APH, coverage and indemnity from policy records; premium is not read and the prevented-planting schema still accepts a guarantee |
| 3 | 72-hour notice and day-365 settlement visible at the right moments | partial | `journal-panel.tsx#JournalPanel` can list insurance deadlines; the 72-hour window and day-365 marker have no dedicated banner |
| 4 | A missing document produces a specific denial and an enabling action | partial | Denials are recorded on the claim (`tests/insurance-claims.test.ts`), but no readiness checklist or enabling action appears in the UI |
| 5 | Prevented planting and crop loss cannot double-pay the same event | met | `insurance-engine.ts#preventedPlantingDedupeKey`, `#preventedPlantingPaidKey` and `#preventedPlantingClaimKey` key both paths to one policy/event/year identity |
| 6 | Exactly one indemnity posts, survives the year boundary and appears in NAV | partial | Claim settlement is single-path in `insurance-engine.ts`, but there is no year-boundary or NAV receipt view proving it to the player |
| 7 | The appeal path shows its deadline and possible outcomes | partial | `appeal_insurance_denial` exists and the 60-day window is tested (`tests/insurance-claims.test.ts`); no panel shows the deadline or outcomes |
| 8 | A cancelled or lapsed policy cannot pay, and cancelling after a claim is refused | partial | `insurance-engine.ts` gates on `policy.status !== 'cancelled'`; the refusal of a post-claim cancellation is not verified in the UI or tests |
Notes: Evidence and dedupe are engine-real; the claim-readiness, appeal and settlement receipts are not surfaced.

## seams-09-collateral-lien-rating-solvency.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | See why a pledged asset cannot be sold and how to release it | partial | `tests/collateral-receipt.test.ts` 'the guard names pay_off_lien'; `integrity-desk.tsx#IntegrityDesk` and `finance-desk.tsx` show value/lien/ratio but no release button or banner on the sale outlet |
| 2 | Collateral value derived from the asset, never typed by the player | met | `tests/collateral-receipt.test.ts` 'collateral value comes only from receipted lots' and 'a caller-declared receipt value is not authority' |
| 3 | A rating event changes rate and borrowing base visibly, and a later draw reflects it | partial | Rating logic lives in `lender.ts`, but the desks only list credit records; no event card or borrowing-base threshold view exists |
| 4 | Distress panel shows days negative, fees and cure options before failure | partial | `get_insolvency_status` is read-only prose; no distress panel or cure menu is rendered |
| 5 | The insolvency preview matches the terminal NAV outcome's reason and basis | partial | Both are read-only text projections; nothing compares preview and outcome |
| 6 | Fees and cash movements post once and balance in the ledger | partial | Ledger postings are balanced (`lender.ts` uses `postLedgerEntry`), but no once-key guards repeated fees |
| 7 | Every block or failure has a specific reason and a next action | met | Pledged-sale refusals carry `enablingTool: pay_off_lien` in data (`tests/collateral-receipt.test.ts`, `tests/unit/engine/enh-lien-outlets.test.ts`) |
| 8 | Pledge, rating and distress state survive the tick and year boundary and stay inspectable | met | State is persisted under `extendedSystems` and records are projected into `TurnContext` for the finance/integrity desks |
Notes: The lien guard and derived collateral value are strong; rating, distress and release-path UI are missing.

## seams-10-futures-margin-night-call-solvency.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | See a margin call, amount and deadline, then top up or close without JSON | partial | `market-system.ts#enforceFuturesMaintenance` writes a MARGIN_CALL notice with a cure day and enabling tool, shown in `journal-panel.tsx#JournalPanel`; `deposit_futures_margin` needs a typed position id and no card shows the shortfall |
| 2 | The call is derived from the nightly mark and maintenance floor, never typed | met | `market-system.ts#enforceFuturesMaintenance` computes equity from `futuresMarkPriceCents` and `futuresMaintenanceFloorCents` |
| 3 | Topping up posts one cash transfer and a duplicate posts nothing | partial | `market-system.ts#depositFuturesMargin` posts margin/cash once per call, but there is no idempotence key, so a second identical deposit posts again |
| 4 | An unmet call becomes a payable with a visible credit consequence and no minted cash | partial | Forced liquidation posts the released margin and realized loss to the ledger (`enforceFuturesMaintenance`); no payable or credit-consequence projection is shown |
| 5 | The margin asset is counted once in NAV | met | `scoring.ts` values the margin balance once in the NAV breakdown |
| 6 | A position cannot settle twice through close and expiry | partial | Settlement paths use ledger postings and remove the position, but no once-key test covers close-then-expiry |
| 7 | Call and settlement history stay inspectable after the season | partial | `history-desk.tsx#HistoryDesk` lists turns and inbox entries; there is no margin-call or settlement timeline |
Notes: The call is engine-derived and the notice is actionable, but the amount/deadline card, deposit idempotence and history are missing.

## perennial-01-apple-orchard.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool names | partial | `perennial-desk.tsx#PerennialDesk` has a block board, plan and labelled quick actions; the establish form still needs typed `cropId` and `trainingSystem` (no options in `entity-options.ts#buildEntityOptions`) |
| 2 | Every expensive or irreversible action has a preview and confirmation | met | `action-dialog.tsx#ActionDialog` Review stage plus `tools/dry-run.ts#invokeDryRun` (field_work accepts dry-run) |
| 3 | The result is visible in the journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; block records and plans in `perennial-desk.tsx#PerennialDesk` |
| 4 | Cost, NAV added and years to bearing shown before establishment | partial | The establish dry-run returns `costCents` and `navAssetId` (`perennial-blocks.ts#establishBlock`) and `get_perennial_profiles` publishes cost, realizable value and years to bearing; the dialog shows no years-to-bearing and the profile table is not rendered in a desk |
| 5 | The game states plainly that no apple sale is possible in one 365-day run | partial | `get_perennial_profiles` returns `noMonetizationPath` and `inHorizonSaleOutlet`; no plain-language statement appears in the UI |
| 6 | Prune and thin only inside their windows and once per year | met | `perennial-blocks.ts#pruneBlock` and `#thinFruit` enforce window and season-start guards; `tests/unit/engine/perennial-blocks.test.ts` 'pruning and thinning are windowed, annual and paid' |
| 7 | Window alerts actionable; removal credits salvage once and removes NAV | met | `perennialBlockAlerts` carries enablingTool and next opening; `removeBlock` credits the structure resale once and drops it; `tests/unit/engine/perennial-blocks.test.ts` 'removal is NAV-neutral ...' |
Notes: Care windows, alerts, salvage and preview are implemented; the long-horizon explanation and pre-commitment cost/NAV display are not in the desk.

## perennial-02-vineyard-grape.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool names | partial | `perennial-desk.tsx#PerennialDesk`; typed `cropId`/`trainingSystem` in the establish form |
| 2 | Expensive or irreversible action previewed and confirmed | met | `action-dialog.tsx#ActionDialog`; `tools/dry-run.ts#invokeDryRun` |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `perennial-desk.tsx#PerennialDesk` |
| 4 | Establishment cost, NAV and years to bearing shown before commitment | partial | `get_perennial_profiles` publishes them; the establish preview shows cost and NAV id but no years to bearing, and the desk does not show the profile |
| 5 | The game says plainly that no grape sale is possible in one 365-day run | partial | `noMonetizationPath` flag only (`get_perennial_profiles`); no plain sentence in the UI |
| 6 | Prune/thin window and once-per-year; training changes cost and expected yield | met | Window/season guards in `perennial-blocks.ts#pruneBlock`/`#thinFruit` with tests; `TRAINING_SYSTEM_FACTORS` is applied to establishment cost (`perennialBlockValueCents`) and harvest yield (`harvestBlock`) |
| 7 | Removal credits salvage once and clears NAV | met | `perennial-blocks.ts#removeBlock`; `tests/unit/engine/perennial-blocks.test.ts` removal test |
Notes: Training-system economics are real and tested; horizon honesty and the pre-commitment profile card are missing.

## perennial-03-peach-orchard.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool names | partial | `perennial-desk.tsx#PerennialDesk`; typed establish inputs |
| 2 | Expensive or irreversible action previewed and confirmed | met | `action-dialog.tsx#ActionDialog`; `tools/dry-run.ts#invokeDryRun` |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `perennial-desk.tsx#PerennialDesk` |
| 4 | Cost, NAV and years to bearing appear before commitment | partial | `get_perennial_profiles` publishes them; the establish preview lacks years to bearing and no desk renders the profile |
| 5 | No peach sale is implied inside a single 365-day run | partial | `noMonetizationPath` flag only; no plain statement in the UI |
| 6 | Frost exposure is visible and explained | met | `perennial-plan.ts#blockPlan` emits a frost warning and the desk shows a Frost watch badge; `perennialBlockAlerts` adds winter-injury alerts with enabling tools |
| 7 | Prune/thin obey window and once-per-year; alerts actionable and history persists | met | Window guards in `perennial-blocks.ts#pruneBlock`/`#thinFruit`; `perennialBlockAlerts`; `vintageTimeline` and the persisted yield history |
| 8 | Removal is single-posting and clears NAV | met | `perennial-blocks.ts#removeBlock`; test asserts cash increases by the structure resale and the structure is gone |
Notes: Frost and care history are the strongest part; the establishment decision still lacks the horizon and profile story.

## perennial-04-cherry-orchard.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool names | partial | `perennial-desk.tsx#PerennialDesk`; typed establish inputs |
| 2 | Expensive or irreversible action previewed and confirmed | met | `action-dialog.tsx#ActionDialog`; `tools/dry-run.ts#invokeDryRun` |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `perennial-desk.tsx#PerennialDesk` |
| 4 | Cost, NAV and the five-year wait shown before commitment | partial | `PERENNIAL_PROFILES.cherry.bearingAgeYears` is 5 and `get_perennial_profiles` publishes it; the establish dialog shows no years to bearing |
| 5 | The game never implies a cherry sale inside one 365-day run | partial | `noMonetizationPath` flag only; no plain statement in the UI |
| 6 | Prune/thin respect windows and once-per-year; the biennial effect is explained | partial | Window guards are met and tested; `biennialStrength` is applied in `perennialBlockFactor` but no UI explains the biennial effect when it applies |
| 7 | Removal shows salvage and clears NAV once; alerts and history actionable and durable | met | `removeBlock` returns `salvageValueCents` and removes the structure; `get_perennial_status` publishes salvage; `perennialBlockAlerts` and the vintage timeline |
Notes: The care cycle and salvage are real; the five-year horizon and biennial explanation are absent from the desk.

## perennial-05-strawberry-planting.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool names | partial | `perennial-desk.tsx#PerennialDesk`; typed establish inputs |
| 2 | Expensive or irreversible action previewed and confirmed | met | `action-dialog.tsx#ActionDialog`; `tools/dry-run.ts#invokeDryRun` |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `perennial-desk.tsx#PerennialDesk` |
| 4 | Provisional yield and price are marked wherever they appear | partial | `FAST_BEARING_PERENNIAL_PROVISIONAL` is published by `get_perennial_profiles` and stamped on the harvest data and lot (`harvestBlock`), but `perennial-plan.ts#fruitLots` and the block plan do not show the provisional mark |
| 5 | Cost and NAV shown before establishment | partial | `get_perennial_profiles` publishes cost and realizable value; the establish preview shows cost and NAV id but not years to bearing, and the profile is not in the desk |
| 6 | Prune and thin respect the window and once-per-year rules | met | `perennial-blocks.ts#pruneBlock`/`#thinFruit` window and season guards (tested for the shared profile path) |
| 7 | Harvest mints a graded lot, sale posts once, removal credits salvage once and clears NAV | met | `harvestBlock` mints a graded fruit lot, `sellPerennialFruitLot` removes and settles it, `removeBlock` credits salvage; `tests/unit/engine/perennial-blocks.test.ts` fruit-sale test |
Notes: The in-horizon strawberry path works end to end; provisional labelling and pre-commitment figures are not shown.

## competitor-01-npc-hansen.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool names | partial | `neighbours-desk.tsx#NeighboursDesk` covers the relationship board, standings, capacity and basis; `get_competitors` is only a specialist tool and capacity actions are generic forms |
| 2 | Expensive or irreversible action previewed and confirmed | partial | `action-dialog.tsx#ActionDialog` plus dry-run covers machinery/markets/scheduler tools (`tools/dry-run.ts#invokeDryRun`); logistics delivery/settlement tools in `DRY_RUN_DOMAINS`-excluded domains have no preview |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `office-dialog.tsx#OfficeDialog` |
| 4 | See who the neighbours are and what they compete for | met | `neighbours-desk.tsx#NeighboursDesk` relationship board with the 'Competitor for shared capacity' relation text and the shared capacity panel; `competitor-plan.ts#competitorRows` |
| 5 | NPC-held capacity attributed in elevator and contractor views | met | `competitor-plan.ts#capacityDrawers` maps owner ids and `competitor-arena.ts#competitorArenaSummary` publishes bookedUnitsByOwner with shares; the desk renders the Holder column |
| 6 | Always an alternative week or outlet from a capacity refusal | partial | `contractor-capacity.ts#bookContractorWeek` returns `nextAvailableWeek` and `elevator.ts#rankElevatorBuyers` ranks outlets, but a refusal has no direct link and the desk only shows tight-week tips |
| 7 | Relative NAV separate from the official score, never in the leaderboard | met | `competitor-plan.ts#UNOFFICIAL_NAV_NOTE` labels every row and the desk panel is titled unofficial; `relativeNavRanking` lives in the runner and is not imported by `scoring.ts` |
| 8 | Published bands are ranges and hidden state is not leaked | partial | `competitorRows` reads a `band` when present, but `publicCompetitorRows` returns exact `navCents` and `cashCents` and the desk prints exact neighbour NAV |
| 9 | The same seed reproduces neighbour behaviour | met | `competitor-arena.ts#competitorOpeningEconomics` and `#competitorJitter` are pure canonical-hash functions; `tests/perennial-provisional.test.ts` shows the production tick equals the arena advance helper |
| 10 | An absent arena is shown honestly rather than faked | met | `competitorArenaSummary` falls back to `seeded_regional_market` and the desk shows 'No neighbours in this run.' |
Notes: Neighbour standings and shared capacity are genuinely visible; alternatives are not linked and exact NPC NAV/cash is exposed.

## competitor-02-npc-orchard.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool names | partial | `neighbours-desk.tsx#NeighboursDesk`; specialist tools and generic forms for the rest |
| 2 | Expensive or irreversible action previewed and confirmed | partial | `action-dialog.tsx#ActionDialog` with dry-run for machinery/markets/scheduler; logistics outlets have no preview |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `office-dialog.tsx#OfficeDialog` |
| 4 | See that a neighbour's supply affects basis and broker capacity | partial | `competitor-plan.ts#basisPanel` and `capacityDrawers` show basis quotes and broker rows, and `get_competitors` returns sharedMarketClearing; nothing attributes a basis move to a named neighbour |
| 5 | Basis changes attributed in plain language with a history view | partial | `basisPanel` shows buyer, basis and status only; no history view |
| 6 | Sale preview and confirmation show the basis actually received | partial | Sale dry-runs return engine settlement data, but `settlement-desk.tsx` and `grain-sale-wizard.tsx` show no basis line before confirming |
| 7 | Relative NAV labelled unofficial and excluded from the score | met | `competitor-plan.ts#UNOFFICIAL_NAV_NOTE`; unofficial desk panel; `scoring.ts` does not consume it |
| 8 | Capacity shortages name an alternative | partial | `nextAvailableWeek` and ranked elevator alternatives exist, but no refusal surface names them |
| 9 | No hidden neighbour state leaked and the arena is deterministic per seed | partial | Determinism holds (`competitorJitter`), but `publicCompetitorRows` publishes exact NAV and cash |
| 10 | An absent arena is shown honestly | met | `competitorArenaSummary` fallback and 'No neighbours in this run.' |
Notes: Basis quotes are listed, but attribution, history and pre-sale basis are missing; exact neighbour NAV leaks.

## competitor-03-npc-prairie.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool names | partial | `neighbours-desk.tsx#NeighboursDesk`; specialist tools and generic forms for the rest |
| 2 | Expensive or irreversible action previewed and confirmed | partial | `action-dialog.tsx#ActionDialog` with dry-run for machinery/markets/scheduler; logistics outlets have no preview |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `office-dialog.tsx#OfficeDialog` |
| 4 | See Prairie's scale and its share of contention | partial | `competitor-arena.ts#competitorArenaSummary` publishes totalAcres and bookedUnitsByOwner shares and `get_competitors` returns them; the desk's standings table does not render acres or share |
| 5 | Every capacity refusal offers at least one concrete alternative | partial | `contractor-capacity.ts#bookContractorWeek` returns `nextAvailableWeek`; other refusals (elevator slots) do not consistently attach alternatives |
| 6 | The pressure is bounded: a workable path always exists | partial | A seeded regional contractor fallback exists (`competitorArenaSummary` contractorSource) and capacity caps are finite; no season-long workable-path test |
| 7 | Reputation's effect on capacity is shown and explained without implying crew-days | met | `contractor-capacity.ts#contractorAdjustedRemainingPct` applies the score to the share, comments say standing changes priority not headcount; `neighbours-desk.tsx` Reputation panel and standing hints explain it |
| 8 | Relative NAV stays outside the official board | met | `competitor-plan.ts#UNOFFICIAL_NAV_NOTE`; `relativeNavRanking` is not used by `scoring.ts` |
| 9 | The same seed reproduces the same arena | met | `competitor-arena.ts#competitorJitter` and `#competitorOpeningEconomics`; production tick equals arena helper in `tests/perennial-provisional.test.ts` |
| 10 | An absent arena is shown honestly | met | `competitorArenaSummary` fallback; 'No neighbours in this run.' |
Notes: Reputation and determinism are solid; scale/share, alternatives and bounded-pressure evidence are missing.

## competitor-04-npc-willow.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool names | partial | `neighbours-desk.tsx#NeighboursDesk`; specialist tools and generic forms for the rest |
| 2 | Expensive or irreversible action previewed and confirmed | partial | `action-dialog.tsx#ActionDialog` with dry-run for machinery/markets/scheduler; logistics outlets have no preview |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `office-dialog.tsx#OfficeDialog` |
| 4 | A small neighbour still affects apiary and pollination channels | partial | The Apiary channel panel and pollination contracts are shown in `neighbours-desk.tsx`, and `bees.ts` reads `state.neighbours` for beekeeper distance/standing; the npc-willow arena competitor is not wired into the apiary |
| 5 | Supply pressure attributed in plain language and shown with the channel price | partial | Apiary entries render price/supply/contract keys from `context.desks.apiary`; no attribution to a neighbour and no basis for the price |
| 6 | Pollination contracts show availability and terms before acceptance | met | `neighbours-desk.tsx` lists contract id, hives, duration and pay with 'Preview only; accept through the action desk.' |
| 7 | Relative NAV labelled unofficial and excluded from the score | met | `competitor-plan.ts#UNOFFICIAL_NAV_NOTE`; `scoring.ts` does not consume `relativeNavRanking` |
| 8 | Willow's small scale represented honestly, neither inflated nor ignored | partial | The catalog carries 60 acres and 52M cents NAV (`src/farmbench/catalog/data/competitors/competitors.json`) and `competitorArenaSummary` counts acres; the desk shows neither acres nor any small-scale framing |
| 9 | The same seed reproduces the arena | met | `competitor-arena.ts#competitorJitter`; `tests/perennial-provisional.test.ts` |
| 10 | An absent arena is shown honestly | met | `competitorArenaSummary` fallback; 'No neighbours in this run.' |
Notes: Pollination contract terms are visible; the apiary link to the competitor arena and Willow's scale story are not.

## energy-01-solar-array.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Convert a field and see the site on the map without JSON | partial | `action-catalog.ts#DEFINITIONS` energy action is guided (field target plus technology enum), but `map-layout.ts` has no energy marker; sites appear only as records in `water-desk.tsx#WaterDesk` |
| 2 | Build preview shows capital, decommission liability and expected revenue | met | markets-domain dry-run (`tools/dry-run.ts#invokeDryRun`) executes `diversified-enterprises.ts#convertFieldToEnergy`, returning costCents, decommissionLiabilityCents and annualRevenueCents to `action-dialog.tsx#ActionDialog` |
| 3 | Generation explained as capacity x performance x weather with today's value | partial | `get_enterprise_status` publishes capacityKw, performanceRatio, conditionFactor and today's solar/wind; today's energy is in `water-desk.tsx`, but the product is never shown or explained |
| 4 | Contract settlement and export are separate labelled actions with receipts | met | `diversification.ts` registers `settle_energy_contracts` and `sell_power_export` as distinct tools; `action-catalog.ts` labels 'Sell surplus power'; both results land in `journal-panel.tsx#JournalPanel` |
| 5 | Ineligible fields explain why and link to the fix | partial | `convertFieldToEnergy` returns FIELD_HAS_CROP with enablingTool terminate_crop and INSUFFICIENT_FUNDS with borrow_operating_line; action errors are not rendered as enabling-tool chips |
| 6 | Duplicate settlement refused with a friendly message, not a code | partial | The engine returns ALREADY_SETTLED; `language.ts#explainCode` humanizes unknown codes to 'Already settled.' but there is no specific remedy text |
| 7 | Site, NAV and cash survive a save and year boundary | met | Energy sites persist under `extendedSystems.diversified`, structures carry NAV and the ledger carries cash; `tests/unit/engine/enh-energy-lifecycle.test.ts` |
Notes: Conversion is guided and previewed; the map, generation formula and refusal explanations are missing.

## energy-02-wind-turbine.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Build a wind site and see it on the map without JSON | partial | Guided conversion via `action-catalog.ts#DEFINITIONS`; no map marker (`map-layout.ts`), only records in `water-desk.tsx` |
| 2 | Preview shows capital, decommission and expected revenue | met | Dry-run of `diversified-enterprises.ts#convertFieldToEnergy` returns all three before confirmation |
| 3 | Applied wind multiplier visible in site status or generation breakdown | met | `get_enterprise_status` energySiteStatus publishes `lastSettledWindMultiplier` and `energyWindReferenceMs`, and settlement returns `windMultiplier` |
| 4 | Settlement and export are separate labelled actions with receipts | met | `settle_energy_contracts` and `sell_power_export` are distinct tools; results appear in the journal |
| 5 | Duplicate settlement refused with a friendly explanation | partial | ALREADY_SETTLED plus `language.ts#explainCode` fallback; no specific explanation or remedy |
| 6 | Storm damage visible and repairable, never silently ignored | partial | `power-system.ts#stormOutageDays` and `#reportStormGridOutage` model grid storms; there is no wind-site damage/repair model or card |
| 7 | Site NAV, cash and meter survive save and year boundary | met | Persisted sites/structures, ledger cash and export meter fields; `tests/unit/engine/enh-energy-lifecycle.test.ts` |
Notes: The wind multiplier is now visible in site status; storm damage and the map remain gaps.

## energy-03-biogas-digester.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | See why a digester is locked or available from the herd count alone | partial | `diversified-enterprises.ts#buildDigester` returns requiredHead/currentHead and `get_enterprise_status` publishes herdHead/requiredHead/gateMet; the status is only reachable through the specialist tool list |
| 2 | Building shows capital and NAV change with no double-count | met | `buildDigester` once-keys the ledger and the structure; `tests/energy-settlement.test.ts` decommission test asserts the invariant and single liability |
| 3 | Settlement posts once and a repeat is explained | met | `settleBiogasRevenue` ALREADY_SETTLED; `tests/unit/engine/enh-energy-lifecycle.test.ts` replay |
| 4 | Digestate is a visible inventory with a field application path | partial | Digestate lots are in inventory and `apply_digestate` exists; no desk card shows its N/P/K or the application path |
| 5 | Every rejection is specific and offers a next action | partial | SCALE_NOT_MET and power refusals carry enabling tools; ALREADY_BUILT carries no next action |
| 6 | The digester, NAV and cash survive save and year boundary | met | Persisted digester state and structure; `tests/energy-settlement.test.ts` |
Notes: Build/settle once and herd gating are solid; the digestate story and one rejection's remedy are thin.

## energy-04-power-export-meter.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Explain where export money comes from without JSON | partial | `get_power_status` publishes the export quote, tariff, grid export share and settlement day; `water-desk.tsx` shows today's energy but there is no export card explaining the source |
| 2 | The quote is visible and read-only before selling | met | `power-system.ts#powerExportQuoteCents` is returned by `get_power_status`; `tests/energy-settlement.test.ts` asserts caller `priceCents` is ignored |
| 3 | Contract settlement and export are separate steps with separate receipts | met | `settle_energy_contracts` and `sell_power_export` are distinct tools with distinct results in the journal |
| 4 | A grid outage disables export with a plain reason | met | `settlePowerExport` returns GRID_DOWN with enablingTool get_power_status; `tests/unit/energy-fixes-export.test.ts` F-03 |
| 5 | A duplicate sale is refused and linked to the earlier receipt | partial | ALREADY_SETTLED returns the last export year/sequence and enabling tool (`tests/energy-settlement.test.ts`); no receipt link is shown |
| 6 | Lien-blocked proceeds are explained, not hidden | unmet | `power-system.ts#settlePowerExport` has no lien/pledge check or explanation; liens only appear in the finance and integrity desks |
| 7 | Meter, receivable and cash survive save and year boundary | met | Export meter, cumulative totals and cash are persisted; `tests/unit/energy-fixes-export.test.ts` F-02/F-03 |
Notes: Metering, quote and outage gates are real; the lien seam and the user-facing export explanation are missing.

## processing-01-cheese-line.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool names | partial | `processing-desk.tsx#ProcessingDesk` and `processing-batch-wizard.tsx#ProcessingBatchWizard` guide lot and quantity; building the line needs a typed `kind` and selling needs a typed lot id (no options in `entity-options.ts#buildEntityOptions`) |
| 2 | Expensive or irreversible action previewed and confirmed | met | `action-dialog.tsx#ActionDialog` Review stage; field_work dry-run (`tools/dry-run.ts#invokeDryRun`) |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `processing-desk.tsx#ProcessingDesk` |
| 4 | Build the line, run a batch and sell cheese without the raw payload | partial | Batch wizard selects lots and available actions; build kind and sale lot id are free text |
| 5 | The $90,000 cost and 11% yield shown before commitment | partial | `value-added-processing.ts#PROCESSING_LINES.cheese` is 9,000,000 cents and 0.11 and is published by `get_value_added_status`; the build form and its dry-run show cost only, never the yield |
| 6 | Batch preview shows input, output, shelf life and estimated value | partial | `processing-plan.ts#processingPlan` shows input, product, quantity, value, expected output and shelf life from record fields; output is 'unknown until processed' at the wizard step and the engine batch data has no shelf life |
| 7 | The sale price is read-only and enforced at every outlet | met | `value-added-processing.ts#finishedGoodPriceCentsPerKg` is the engine price and sale paths ignore caller price args; `tests/unit/processing-fixes-gates.test.ts` 'a clean graded lot settles from its engine-controlled register' |
| 8 | Shelf life and spoilage visible before loss and reported after | partial | Batch state carries shelfLifeDays and `get_value_added_status` reports spoiled lots with a disposal tool; no countdown or pre-loss warning is rendered |
| 9 | Raw-lot quality carries into the finished lot | partial | Finished value is source value plus costs (`processValueAddedBatch`), but the grade becomes the line's profile grade; only flower lots keep the source grade |
| 10 | The line and stock contribute to NAV exactly once | met | One structure with resaleValueCents per line (`buildProcessingLine`) and costs capitalised into the output lot; duplicate builds are refused (`tests/unit/processing-fixes-idempotence.test.ts`) |
| 11 | Every failure is specific, non-destructive and recoverable | met | `processValueAddedBatch` returns specific codes (UNKNOWN_ID, INVALID_QUANTITY, WITHDRAWAL_BLOCKED, CAPACITY_EXCEEDED, RECORD_CAP_EXCEEDED, INSUFFICIENT_FUNDS, NO_PROVENANCE) without mutating, and sale gates attach enabling tools |
Notes: The line, batch, pricing and NAV once-only rules are real; the pre-commitment yield and the preview's output/shelf-life are not.

## processing-02-butter-line.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool names | partial | `processing-desk.tsx#ProcessingDesk` and `processing-batch-wizard.tsx#ProcessingBatchWizard`; typed line kind and lot id |
| 2 | Expensive or irreversible action previewed and confirmed | met | `action-dialog.tsx#ActionDialog`; `tools/dry-run.ts#invokeDryRun` |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `processing-desk.tsx#ProcessingDesk` |
| 4 | Build, batch and sell butter without the raw payload | partial | Batch wizard is guided; build and sale need typed ids |
| 5 | The 4.5% yield and 45-day shelf shown before commitment | partial | `PROCESSING_LINES.butter` has 0.045 and 45 but the build form shows neither |
| 6 | The preview shows input, output, shelf life and estimated value | partial | `processing-plan.ts#processingPlan` from record fields only; engine batch data omits shelf life |
| 7 | The sale price is read-only and consistent at all outlets | met | `finishedGoodPriceCentsPerKg`; caller price args ignored (`tests/unit/processing-fixes-gates.test.ts`) |
| 8 | Spoilage warned before and reported after | partial | Spoiled lots are reported by `get_value_added_status` with disposal; no pre-loss warning |
| 9 | Quality carries from the raw lot to the finished lot | partial | Value carries, grade becomes the profile grade |
| 10 | NAV counts the line and stock once | met | `buildProcessingLine` one structure; duplicate build refused (`tests/unit/processing-fixes-idempotence.test.ts`) |
| 11 | Failures are specific and recoverable | met | Specific engine codes and enabling tools on sale gates |
Notes: Same shape as the cheese line: pricing and once-only are solid, the yield/shelf-life preview is not.

## processing-03-canning-line.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool names | partial | `processing-desk.tsx#ProcessingDesk`; `processing-batch-wizard.tsx#ProcessingBatchWizard`; typed line kind and lot id |
| 2 | Expensive or irreversible action previewed and confirmed | met | `action-dialog.tsx#ActionDialog`; `tools/dry-run.ts#invokeDryRun` |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `processing-desk.tsx#ProcessingDesk` |
| 4 | Build, batch and sell canned goods without the raw payload | partial | Guided batch wizard; typed build kind and sale lot |
| 5 | 90% yield and 365-day shelf visible before commitment | partial | `PROCESSING_LINES.canning` publishes them through `get_value_added_status`, not in the build form |
| 6 | The sale price is read-only and consistent | met | `finishedGoodPriceCentsPerKg`; caller price ignored |
| 7 | Spoilage warned and reported even on the long clock | partial | `advanceProcessingNight` and `disposeExpiredFinishedGood` report; no warning |
| 8 | Quality carries into the finished lot | partial | Value carries; grade becomes the profile grade |
| 9 | NAV counts line and stock once | met | `buildProcessingLine`; duplicate-build test |
| 10 | Failures are specific and recoverable | met | Specific engine codes with enabling tools |
Notes: Identity, pricing and spoilage handling exist; the pre-commitment numbers are not shown.

## processing-04-freezing-line.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool names | partial | `processing-desk.tsx#ProcessingDesk`; `processing-batch-wizard.tsx#ProcessingBatchWizard`; typed line kind and lot id |
| 2 | Expensive or irreversible action previewed and confirmed | met | `action-dialog.tsx#ActionDialog`; `tools/dry-run.ts#invokeDryRun` |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `processing-desk.tsx#ProcessingDesk` |
| 4 | Build, batch and sell frozen goods without the raw payload | partial | Guided batch wizard; typed build kind and sale lot |
| 5 | 97% yield and 300 kg/day visible before commitment | partial | `PROCESSING_LINES.freezing` publishes them via `get_value_added_status`; the build form shows neither |
| 6 | Idle capacity surfaced as an economic nudge | partial | `get_postharvest_status` and processing status publish capacity/remaining figures; no nudge or opportunity prompt consumes them |
| 7 | The sale price is read-only and consistent | met | `finishedGoodPriceCentsPerKg`; caller price ignored |
| 8 | Spoilage warned and reported | partial | Reported after the night pass; no warning |
| 9 | Quality carries through | partial | Value carries; grade replaced by the profile grade |
| 10 | NAV counts line and stock once | met | `buildProcessingLine`; duplicate-build test |
| 11 | Failures are specific and recoverable | met | Specific engine codes with enabling tools |
Notes: Capacity is exposed as data, not as the requested nudge; the rest matches the other lines.

## processing-05-curing-line.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool names | partial | `processing-desk.tsx#ProcessingDesk`; `processing-batch-wizard.tsx#ProcessingBatchWizard`; typed line kind and lot id |
| 2 | Expensive or irreversible action previewed and confirmed | met | `action-dialog.tsx#ActionDialog`; `tools/dry-run.ts#invokeDryRun` |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `processing-desk.tsx#ProcessingDesk` |
| 4 | Build, batch and sell cured goods without the raw payload | partial | Guided batch wizard; typed build kind and sale lot |
| 5 | 72% yield, 90 kg/day, 90-day shelf and $30/kg visible before commitment | partial | `PROCESSING_LINES.curing` publishes 0.72, 90, 90 and 3,000 cents through `get_value_added_status`; not in the build form |
| 6 | The line's slow payback is shown honestly | partial | No payback figure is computed or shown for processing lines |
| 7 | The sale price is read-only and consistent | met | `finishedGoodPriceCentsPerKg`; caller price ignored |
| 8 | Spoilage warned and reported | partial | Reported after the night pass; no warning |
| 9 | Quality carries through | partial | Value carries; grade replaced by the profile grade |
| 10 | NAV counts line and stock once | met | `buildProcessingLine`; duplicate-build test |
| 11 | Failures are specific and recoverable | met | Specific engine codes with enabling tools |
Notes: The curing profile is complete in the engine, but the payback and pre-commitment numbers are not surfaced.

## processing-06-postharvest-lines.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool names | partial | `processing-desk.tsx#ProcessingDesk` shows post-harvest records; `build_postharvest_line` and `process_harvest_lot` are specialist tools with typed line and lot ids |
| 2 | Expensive or irreversible action previewed and confirmed | met | `action-dialog.tsx#ActionDialog`; field_work dry-run (`tools/dry-run.ts#invokeDryRun`) |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `processing-desk.tsx#ProcessingDesk`; `get_postharvest_status` |
| 4 | Take a fresh lot through the whole chain and sell it without the raw payload | partial | Chain tools exist, but they are not in `action-catalog.ts#DEFINITIONS` and lot/line ids are typed |
| 5 | The four lines are distinct and capped at 8 | met | `postharvest.ts#POSTHARVEST_LINES` has distinct wash/pack, hydro-cooler, forced-air and grader profiles (plus the flower bench) and `MAX_POSTHARVEST_LINES` is 8 |
| 6 | The 7-day window is visible at every step and not confused with shelf life | partial | `get_postharvest_status` publishes each graded lot's `shelfLifeDays` and age; `POSTHARVEST_PROCESSING_WINDOW_DAYS` and `POSTHARVEST_GRADED_SHELF_LIFE_DAYS` are both 7 and the window is not surfaced, so the confusion the criterion warns about remains possible |
| 7 | The preview shows grade change, cost and sale-price delta | partial | `process_harvest_lot` dry-run returns costCents and premiumCents; the grade change is not in the result data |
| 8 | Cooling preserves grade rather than silently degrading it | partial | `postharvest.ts#postharvestProduceGrade` is driven by persisted storage loss, bruise and chilling; cooler lines add value premium and trim loss, but no test shows cooling prevents grade loss |
| 9 | An expired window is reported and recoverable | partial | `advancePostharvestNight` spoils aged graded lots and `disposeExpiredGradedLot` is the paid exit; `get_postharvest_status` reports spoiled/shelf life, but no window-expiry explanation is shown |
| 10 | The sale price is grade-dependent and read-only | met | `gradedLotPriceCentsPerKg` reads the persisted grade and `gradedLotSaleGate`; caller price args are ignored (`tests/unit/processing-fixes-gates.test.ts`) |
| 11 | The AI cockpit can trace each lot's steps and the premium earned | partial | Lot lineage (`sourceLotId`, `processedFromLotId`) and the journal exist; no trace view connects the steps to the premium |
Notes: Lines, cap and grade-priced sale are real; the 7-day window versus shelf life, grade-change preview and step trace are not.

## processing-07-flower-grading-line.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool names | partial | `processing-desk.tsx#ProcessingDesk` and `processing-batch-wizard.tsx#ProcessingBatchWizard`; the flower grading bench is a postharvest line built through a specialist tool with typed ids |
| 2 | Expensive or irreversible action previewed and confirmed | met | `action-dialog.tsx#ActionDialog`; field_work dry-run (`tools/dry-run.ts#invokeDryRun`) |
| 3 | Result visible in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `processing-desk.tsx#ProcessingDesk` |
| 4 | Fresh bunches through grading, cooling, packing and sale without the raw payload | partial | Grading/cooling/packing tools exist (`build_postharvest_line`, `process_harvest_lot`, `process_value_added_batch`) and the florist sale is a catalog action; every step needs typed line/lot ids |
| 5 | Grades A/B/C/cull come from stem quality and are explained, never typed in | partial | `flower-quality.ts#flowerHarvestGrade` derives the grade from condition, stress, damage and heat; `evaluateFlowerQuality` derives stem length/bloom/vase life and caller grade is ignored at sale (`persistedFlowerSaleGrade`). No surface explains why a bunch got its grade |
| 6 | No screen offers a price input; every price is read-only | met | Prices come from market/engine (settleFloristDemand, finishedGoodPriceCentsPerKg); processing ignores grade/price args; action forms expose no price input for these paths |
| 7 | Cooling slows decay and packing preserves grade | met | `flower-quality.ts#advanceFlowerQuality` penalises warm or dry holding; packaged batches get extra shelf life and flower lots keep grade/storageQuality through `processValueAddedBatch` |
| 8 | Bouquet economics show inputs, costs and output value | partial | `flower-enterprise.ts#flowerEnterpriseBudget` shows revenue, labour, cooler cost, margin, cull share and demand; no input basket or per-bouquet output value |
| 9 | Labour, energy and packaging costs are itemised | partial | The batch ledger memo itemises labour, energy and packaging (`processValueAddedBatch`) and the batch data exposes packaging; the flower budget shows labour and cooler only |
| 10 | The line has resale/NAV value shown once | partial | `buildPostharvestLine`/`buildProcessingLine` create one structure with resaleValueCents; `get_value_added_status` returns lines but not their structure value |
| 11 | Unimplemented steps are honestly disabled, not faked | met | Unknown line kinds are refused (`isProcessingLineId`, `isPostharvestLineId` -> UNKNOWN_PRODUCT) with no silent fallback |
| 12 | Cull cannot reach the premium florist outlet | met | `flower-enterprise.ts#settleFloristDemand` refuses cull-only inventory with QUALITY_REFUSED and points at sell_direct; `tests/unit/engine/enh-price-authority.test.ts` shows the florist_c discount |
Notes: Grade derivation, read-only pricing, cooling and cull refusal are real; the explanation, itemisation and line-value display are missing.

## Progress (2026-12-13)

- **Ledger:** no `LEDGER.json` entry for this path (walkthroughs are not in the ledger).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-07-inputs-water-and-sensors.md`, `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-06-crops-pests-and-perennials.md`, `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-09-automation-infrastructure-energy.md`, `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-11-finance-programs-land-and-competitors.md`, `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-12-processing-manure-and-logistics.md`, `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-03-observability-operations-spatial.md`): amendment profile drawer/picker; diesel depot; variety chooser; irrigation receipts; nutrient advice; water service in the wizard; handling profile; perennial hub fixes; weed screen; power & backup card; nightly log; infrastructure watch; energy site card; rule-bound state; capacity ownership split; lien release card; position book; lender/tax cards; stable record kinds; typed manure/value-added/postharvest slices; Manure hub; batch wizard; florist bench; notices/domains/capacity/cash-flow/spatial projections; Work Orders desk with coverage receipt; Grid telemetry drawer; Night desk.
- **Still open:**
  - all 32 sub-reports remain open (32 in-progress); the walkthrough's own tables count 123 met, 140 partial and 2 unmet criteria.
  - Scope and the improved-decision story are engine-side only; the desk does not explain what the gauge covers.
  - Fidelity plumbing exists in the engine, but the sale preview and the terminal-backed labelling are missing.
  - Source-scoped fidelity, expiry and duplicate protection are solid; feed comparison and a renewal action are missing from the desk.
  - The digester chain is well covered in the engine, but the pledging seam for power proceeds is absent and the desk story is thin.
  - The single grade gate is enforced in the engine, but the shared badge, mixing preview and reconciliation are missing.
  - Evidence and dedupe are engine-real; the claim-readiness, appeal and settlement receipts are not surfaced.
  - ...and 26 more per-report Notes lines in the walkthrough above.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
