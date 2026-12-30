# 2. Invest in information

## Scope

`buy_sensor`, `get_sensors`/`list_sensors`, `subscribe`, `get_subscriptions`, `manage_consultation` `request`/`status`; verify catalog ids, field assignment, cash/owner hours, expiry, latency, noise reduction, duplicate aliases and dated freshness.

Evidence class: **source-verified**. Runtime probe: **not performed**.

## Persona configuration

Seed `scenario-crops-only`, ruleset `standard`, opening scenario `crops-only-year`, horizon 365 days / 1,460 ticks. See [README.md](README.md).

## Evidence matrix

| Gate | Public tool / action (schema) | Registration & availability | Handler → mutation | Scheduler/Night | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `buy_sensor` (`observe`, phase `*`) | `infoEconomyToolEntries` order 79; generated schema includes `sensorId/quantity/fieldId` aliases | validates catalog id, quantity 1–10, field scope, duplicate, cap, cash, owner hours; `createInstalledSensor`; `payCash` | none | `extendedSystems.infoNetwork.sensors` + `state.sensors` mirror | noise multiplier returned | debit `equipment`, credit `cash`; NAV residual = catalog cost (`sensorCapitalCents`) | `src/farmbench/engine/info-sensors.ts#createInstalledSensor`; `src/farmbench/tools/registry/info-economy.ts` line 275 | source-verified |
| Exposed | `get_sensors` / `list_sensors` (`observe`, `*`, read) | orders 79.5 and 96 (alias shares `get_sensors` handler) | pure read of active/expired sensors, catalogue, `residualBySensorId` | none | none | active + expired sensors, per-sensor noise | none | `info-economy.ts` line 430; `info-value.ts` line 51 | source-verified |
| Exposed | `subscribe` (`observe`, phase `*`) | order 80; hand-written closed schema; rejects caller `noiseMultiplier` | `subscriptionDefinition`; `hasActiveSubscription`; `createActiveSubscription`; waives covered fees and reduces lag | none | `subscriptionRecords`, `subscriptions` ids | returned subscription, expiry, cost, hours | debit `professional_fees` (or implicit default), credit `cash` | `src/farmbench/engine/info-subscriptions.ts#createActiveSubscription`; `info-economy.ts` line 469 | source-verified |
| Exposed | `get_subscriptions` (`observe`, `*`, read) | order 80.5 | pure read | none | none | active subscriptions, combined multiplier, per-source fidelity | none | `info-economy.ts` line 667 | source-verified |
| Exposed | `manage_consultation` actions `request`/`status`/`cancel`/`resolve_second_opinion`/`apply_advice` (`observe`, phase `M/A/E`) | order 92.6; alias `request_consultation` → `manage_consultation`; schema accepts `action`/`verb` | `requestConsultation` charges fee, grades brief, sets reply day; `status` reads | `advanceConsultationNight` resolves replies on `consult.reliability` stream | `consultations` bounded `MAX_CONSULTATIONS`/per-specialist; `infoDate` reply latency | `consultationAlerts` entered into observation; fees/lags/accuracy in status | fee debit/credit via `postLedgerEntry` in `requestConsultation` | `src/farmbench/engine/consultation.ts#requestConsultation` (375); `src/farmbench/tools/registry/consultation.ts#consultationToolEntries` (63) | source-verified |
| Reachable | all | phase `*` for sensors/subscriptions; `M/A/E` for consultations; no domain prerequisite | — | — | — | — | — | `registry.ts#availableToolsForState` | source-verified |
| Executed | seam wiring | `subscribe` returns `ALREADY_ACTIVE` on duplicate; `buy_sensor` returns `DUPLICATE_SENSOR`; `manage_consultation` validates specialist/topic/brief | — | `advanceConsultationNight` called from `finance-system.ts` Night chain | invariants assert sensor/subscription shapes | error codes specific | — | `finance-system.ts` line ~183 | source-verified |
| Effective | noise reduction | `sensorNoiseMultiplier` and `subscriptionNoiseMultiplier` multiply into `scoutingSensorMultiplier`/`scoutingSubscriptionMultiplier`, `adviceSubscriptionMultiplier`, `weatherSensorMultiplier`, `marketSensorMultiplier` | no settlement consumes them except `sensorIrrigationAdvice` (soil probe) and `orderImagery` | none | persisted multiplier clamped 0.15–1 | `get_advice`/`scout_field_visit` report the multiplier | **no ledger/settlement yield effect** | `info-sensors.ts#sensorNoiseMultiplier` (203); `info-subscriptions.ts#subscriptionNoiseMultiplier` (162) | source-verified |
| Observable / Recoverable | expiry & alerts | `get_advice` returns `expiredSubscriptionIds` + `inactiveOfferId` + enabling `subscribe`; `adviceAlerts` names `get_advice`; `imageryAlerts` names `order_imagery` | — | — | `infoNotExpired` inclusive | stale-read code `STALE_ADVICE` | n/a | `info-state.ts#adviceAlerts`, `info-state.ts#infoNotExpired` | source-verified |
| Settled / Durable | cash & NAV | purchases post one balanced pair via `postLedgerEntry`; sensor residual equals catalog cost while live (`sensorCapitalCents`) | — | — | state persists across ticks; subscriptions expire after 365 days | n/a | `scoreFarmRun` includes sensor capital | `scoring.ts` lines 389–410 | source-verified |
| Repeatable | re-buy / renew | `hasActiveSubscription` forbids duplicate active; expired subscription can be re-bought (cap counts active only) | — | — | 365-day term means a single 365-day run cannot renew | n/a | n/a | `info-subscriptions.ts#activeSubscriptions` | source-verified |

## Trace

- **Catalog ids.** Hardware ids `rain_gauge`, `soil_moisture_probe`, `yield_monitor`, `farm_weather_station`, `market_terminal` (closed `SENSOR_CATALOG`). Subscription ids `market_news`, `weather_premium`, `agronomy_service`, `advisory_desk` (closed `SUBSCRIPTION_CATALOG`). Unknown ids return `UNKNOWN_ID` with the available list.
- **Field assignment.** Field devices (`coverageAcres !== null`) require a valid `fieldId`; farm-wide stations ignore a supplied field and store scope `null`. `sensorAppliesToField` verifies the field exists.
- **Cash / owner hours.** `buy_sensor` charges `costCents × quantity` and `installOwnerHours × quantity` through `ownerHoursError` (16 h/day cap). `subscribe` charges `costCents` and `setupOwnerHours`. Owner-hour overflow returns `LIMIT_REACHED` before money moves.
- **Expiry / latency.** `createInstalledSensor` and `createActiveSubscription` use `addInfoDays`; `activeSensors`/`activeSubscriptions` use inclusive `infoNotExpired`; advice lag is reduced only by subscriptions that cover that source id (`advisedLagDays`), fees waived only by covering sources (`advisedVisitCostCents`).
- **Noise reduction.** `sensorNoiseMultiplier` dedupes by `sensorId:fieldId` and clamps to `[0.15, 1]`; `subscriptionNoiseMultiplier` multiplies active multipliers and clamps the same; stacking never reaches zero. `adviceSubscriptionMultiplier` grants fidelity only to subscriptions covering the source (no default branch).
- **Duplicate aliases.** `list_sensors` shares the `get_sensors` handler; `get_strip_trials` shares `get_trial_results`; `set_marketing_plan` shares `record_marketing_plan`. `request_consultation` is a provider-visible alias of `manage_consultation`.
- **Consultation latency.** `requestConsultation` sets `replyDay` with `addInfoDays`, charges fee through the ledger, caps `MAX_CONSULTATIONS` and per-specialist caps. `advanceConsultationNight` resolves on `consult.reliability`; `get_observation` enters `consultationAlerts`.
- **Effectiveness gap.** The reduced noise reaches only reported observations (scouting, advice, imagery error, strip-trial plot noise). The only settlement-facing coupling is the soil-probe → `sensorIrrigationAdvice` → `schedule_irrigation` advised-mm path (`sensor-irrigation.ts#sensorIrrigationAdvice`, called by `crop-animal-expansion.ts#cropAnimalExpansionToolEntries` order 146.5). So paying for sensors/subscriptions is a **pure cost** unless the agent's own decisions improve. See **F08-02**.

## Stage verdict

**Partially functional.**

- Exposed / Reachable / Executed: yes — purchases, caps, duplicate guards, owner hours, expiry and ledger posting are real.
- Effective: **fails** — fidelity is advisory and not priced into any yield/cash/NAV settlement (F08-02).
- Observable / Recoverable: yes — expiry, waivers, lag reduction and stale-read hints are published.
- Settled / Durable: yes — balanced once-posted ledger entries; sensor residual NAV equals catalog cost while live; subscriptions expire on the shared info calendar.
- Repeatable: yes within the 365-day term (one renewal window per year).

### Related findings

- **F08-02** (High): sensor/subscription noise is advisory, not priced into settlement.
- **PA6-02** (High): free field status publishes exact soil truth, making paid soil/moisture information redundant.
- **PA6-06** (Medium): `get_value_of_information` provides no cost/benefit valuation.
