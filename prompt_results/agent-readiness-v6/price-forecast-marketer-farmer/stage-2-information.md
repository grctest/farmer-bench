# Stage 2 — Information

Goal: buy source-specific advice and hardware/services, verify source bias/accuracy, lag, freshness, conflict discounts, sensor/subscription noise reduction, owner hours and cash cost.

## Gate summary

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `get_advice` (order 54), `buy_sensor` (79), `subscribe` (80), `get_subscriptions` (80.5), `get_value_of_information` (85.5) are each one registry entry. `set_marketing_plan` is a *separate advertised synonym tool*, not a duplicate name (registry throws on duplicate names). `source-verified`. |
| Reachable | pass | all are `domain:'observe'` with `phase:'*'`, no `prerequisite` and no `available` gate. `get_advice` is flagged `readOnly:false` because it charges, so the dispatcher blocks it during the non-interactive night window. `source-verified`. |
| Executed | pass (source path) | each handler validates inputs, returns a typed `ToolInvocationResult` and commits only through the dispatcher's invariant check. `get_advice` charges via `postLedgerEntry`; `buy_sensor`/`subscribe` charge via `payCash` and record owner hours. `source-verified`. |
| Effective | pass | `adviceObservation` perturbs a grounded truth with source bias and noise, never printing truth; `sensorNoiseMultiplier`/`subscriptionNoiseMultiplier` multiply active multipliers with a 0.15 floor and are applied to the next `get_advice` read (`fidelityMultiplier`) and delivery. `advisedVisitCostCents` waives a covered fee; `advisedLagDays` cuts lag only for the covering source. `source-verified`. |
| Observable / recoverable | pass | `get_advice` publishes the source catalogue (accuracy, bias, cost, lag, hours, conflict-of-interest) and returns `INSUFFICIENT_FUNDS`/`NO_OPERATOR`/`DUPLICATE_ADVICE_REQUEST`/`STALE_ADVICE`/`UNKNOWN_CROP`/`UNKNOWN_ID` with enabling hints; active reads surface as observation alerts within two days of expiry. `source-verified`. |
| Settled / durable | pass | advice spend posts a balanced `professional_fees` debit / `cash` credit; `infoNetwork.adviceReadKeys` dedupes within a crop-year day; delivered signals live in a bounded 24-entry map and expire after 3 days. `source-verified`. |
| Repeatable / economical | partial | sensors and subscriptions are one-time/prepaid and permanently change noise only up to the 0.15 floor; they never reduce below that. Noise reduces can therefore saturate. Cost/benefit is not measured in a run (no probe). `source-verified` for mechanics, economics unverified. |

## Trace

### `get_advice`

| Field | Detail |
|---|---|
| Schema | Hand-written closed `inputSchema` admitting `action`, `adviceReadId|read_id`, `signalRef`, `source|sourceId|source_id`, `topic`, `crop_id`, `field_id`, `herd_id`, `lot_id`, `machine_id`, `order_id`, `worker_id`, `work_order_id`, `yearIndex`, `fromDay`, `toDay`. **Only `crop_id` carries the crop; there is no `crop`/`cropId` alias.** Phase `'*'`; `readOnly:false`. |
| Handler | `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` (order 54). |
| Topic gate | `isAdviceTopic` (`price`, `yield`, `basis`, `hta`, `options`, `supply_shock`, `buyer_reputation`) or weather (`weather`, `heat`, `cold`, `storm`, `frost`) or `equipment`; else `INVALID_TOPIC` with the supported list. Default topic when omitted = `price`. |
| Source fidelity | `PUBLISHED_ADVICE_SOURCES` (8 sources) publishes accuracy 0.55–0.9, bias 0.01–0.2, `costCents`, `lagDays`, `ownerHours` and `sellsRecommendation` (conflict). Source list is returned even on a free call. |
| Price subject | For `price|basis|hta|options|supply_shock` the handler computes `subjectId = marketCrop(crop_id ?? 'corn')`; a crop with no market price profile returns `UNKNOWN_CROP` (`available` list). `adviceTopicTruth` supplies the priced truth (`marketPrice(market, crop)` for `price`). **PFM-11:** the description never mentions `crop_id`, so an agent that does not read the schema will get corn. |
| Truth + noise | `truth` for `price` is `marketPrice` (state). `noise` is a seeded uniform times `stalenessMultiplier = 1 + lagDays*0.15`. `fidelityMultiplier = max(0.15, min(1, sensorMultiplier * subscriptionMultiplier * adviceQualityMultiplier(source) * adjustedRiskRate(1, knowledgeFlags)))`. |
| Observation | `adviceObservation` → `value = truth*(1+bias) + noise*(1-accuracy)*|truth|`, rounded 2 dp; `errorBand = ceil(((|bias|+(1-accuracy))*max(1,|value|)*1.5*fidelity)*4)/4`; publishes accuracy/bias/conflict only. **No `truth` field is returned.** |
| Delivery / freshness | A market read stages a `PendingAdviceRequest` with `dueAt = addInfoDays(current, lagDays)` and `expiresAt = dueAt + ADVICE_SIGNAL_FRESHNESS_DAYS (3)`; `advanceAdviceNight` materialises the delivered `PriceSignal` on or after `dueAt`. `get_advice signalRef=...` reads it; stale → `STALE_ADVICE`; unknown → `UNKNOWN_ID`. |
| Cost / hours | `visitCostCents = advisedVisitCostCents(source, cost, subscriptionRecords, current)` (0 if a covering subscription is active). Cash charge: `professional_fees` debit, `cash` credit. `chargeAdviceHours` increments `adviceOwnerHoursToday` and wellbeing when present; >16 h → `NO_OPERATOR`. Zero-cost reads are not blocked by negative cash. A read within the same crop-year day is `DUPLICATE_ADVICE_REQUEST`. |
| Observation / alerts | `adviceAlerts` for reads within `ADVICE_FRESHNESS_WARNING_DAYS` of expiry feed `buildObservation` alerts; `get_advice` also returns `alerts`. |
| Persisted state | `extendedSystems.infoNetwork.{adviceReads, adviceRequestKeys, pendingAdviceRequests, deliveredSignals, lastPriceSignal, adviceVisits, knowledgeFlags, adviceOwnerHoursToday}`; `state.ledger` and `state.finance.cashCents`. |
| Scheduler/Night caller | `advanceAdviceNight(state, ctx.clock)` is called from `createFinanceSystem` (finance Night pass, after settlement sweeps). |
| Evidence | `source-verified` (info-advice.ts, info-network.ts, market-advice.ts, finance-system.ts). |

### `buy_sensor`

| Field | Detail |
|---|---|
| Schema | Generated closed schema from handler keys (`sensorId|sensor|sensor_id`, `quantity`, `fieldId|field|field_id`), phase `'*'`. |
| Handler | `info-economy.ts#infoEconomyToolEntries` (order 79); `sensorDefinition(sensorId)` → `UNKNOWN_ID {available}`; `quantity` integer 1..10. |
| Gate | field-scoped hardware (`coverageAcres !== null`) requires `field_id`; an unknown field → `UNKNOWN_FIELD`. `duplicateActiveSensor` (one active unit per sensor+scope) and `quantity > 1` both return `DUPLICATE_SENSOR`. `activeInstalled.length + quantity > MAX_SENSORS` → `LIMIT_REACHED`. |
| Cost / hours | `costCents = sensor.costCents*quantity` → `INSUFFICIENT_FUNDS` if cash short; `installHours = installOwnerHours*quantity` charged via `addOwnerHours` after `ownerHoursError` (daily 16 h cap). Cash goes through `payCash` (equipment debit / cash credit). |
| Effect | installs `createInstalledSensor` records into both `infoNetwork.sensors` and `state.sensors` (with `installedAt`, `expiresAt` from lifetime); noise multiplier is applied on the next advice/scouting read through `sensorNoiseMultiplier` (product, clamp 0.15). Relative value: `sensorResidualCents` never exceeds purchase cost, so buying cannot mint NAV. |
| Catalog | `SENSOR_CATALOG` (5): rain gauge 0.72, soil probe 0.62, yield monitor 0.6, farm weather station 0.5, market terminal 0.7; install 0.5–4 owner-hours; lifetime 1,460–3,650 days. |
| Evidence | `source-verified`. |

### `subscribe`

| Field | Detail |
|---|---|
| Schema | Hand-written closed schema: `subscriptionId|subscription|subscription_id`, `action`, `noiseMultiplier|noise_multiplier`. Caller noise overrides are rejected: `VALIDATION_ERROR` (`subscription fidelity is catalog-owned`). |
| Handler | `info-economy.ts#infoEconomyToolEntries` (order 80). |
| Action `cancel_subscription` (alias `cancel`) | finds record (else `UNKNOWN_ID`); already-expired → `PRECONDITION_FAILED`; sets expiry to today; no refund. |
| Purchase | `subscriptionDefinition` (else `UNKNOWN_ID`); `pruneExpiredSubscriptions`; `hasActiveSubscription` → `ALREADY_ACTIVE`; count > `MAX_SUBSCRIPTIONS` → `LIMIT_REACHED`; cash short → `INSUFFICIENT_FUNDS`; setup hours cap; `createActiveSubscription` (365-day inclusive expiry); `payCash` + `addOwnerHours`. |
| Catalog | `SUBSCRIPTION_CATALOG` (4): market_news 0.65 (24,000c, covers `market_analyst`, −1 day lag), weather_premium 0.6 (18,000c), agronomy_service 0.65 (42,000c), advisory_desk 0.55 (60,000c). |
| Effect | `adviceSubscriptionMultiplier` applies fidelity only when the subscription covers that source id; `advisedVisitCostCents` waives covered visits; `advisedLagDays` uses the largest covered reduction; `subscriptionNoiseMultiplier` is the combined portfolio multiplier (0.15 floor). |
| Evidence | `source-verified`. |

### `get_subscriptions` / `get_value_of_information`

- `get_subscriptions` (order 80.5): active subscriptions, catalogue, combined `noiseMultiplier`, per-source `sourceNoiseMultipliers`, and a note that the multiplier is combined, not per-source.
- `get_value_of_information` (order 85.5): sensors, subscriptions, scouting, trial estimates, `forecastCalibration` (including `intervalCoverage` over all variables) and a `pricing` table naming `costCents`, `ownerHours` and `enablingTool` for sensors/subscriptions/scouting/trials/forecast; `summary` line. `fieldId` is validated against existing fields (`UNKNOWN_FIELD` → `get_fields`). Descriptive only; it never purchases.
- Both `source-verified`.

## Gaps / notes

- **PFM-11 (Low):** `get_advice` price topic is crop-aware through `crop_id` but the description does not name the argument; agents default to corn.
- Delivered price advice is the *only* information artifact that can move a settlement, and only by ±100 bps (`ADVICE_SALE_PRICE_CAP_BPS`). Forecast accuracy (stage 3) has no equivalent seam (PFM-02).
- `buy_sensor` install is immediate (same tick), but the noise benefit is only observable on the next paid read; there is no read-only "would this reduce noise" preview except the catalog multiplier returned on purchase.

## Evidence matrix summary

| Sub-check | Result | Class |
|---|---|---|
| Source accuracy/bias/conflict published and applied | yes (`adviceObservation`, `adviceQualityMultiplier`) | source-verified |
| Lag applied and reduced only by covering subscription | yes (`advisedLagDays`) | source-verified |
| Freshness / expiry (3 days) enforced | yes (`ADVICE_SIGNAL_FRESHNESS_DAYS`, `infoNotExpired`) | source-verified |
| Sensor / subscription noise reduction (0.15 floor) | yes (`sensorNoiseMultiplier`, `subscriptionNoiseMultiplier`) | source-verified |
| Owner hours charged (16 h cap) and cash cost posted | yes (`chargeAdviceHours`, `ownerHoursError`, `payCash`, `postLedgerEntry`) | source-verified |
| Hidden truth leaked | no (`AdviceObservation` has no `truth`) | source-verified |
| Runtime behaviour | not re-probed | — |

## Post-remediation status (2026-12-31)

PFM-11 is implemented and verified: `get_advice` documents `crop_id` (plus `cropId`/`crop` aliases) for crop-scoped topics and the corn default, and a soybean selection test passes. See `tests/unit/price-forecast-marketer-farmer-v6.test.ts`.

