# Stage 2 — Invest in information

Can the agent buy sensors and subscriptions, request specialist advice and triage physical mail, and does that spending actually reduce uncertainty without publishing hidden truth?

Intended behavior: `lat.md/information-programs.md#Sensors and subscriptions` defines hardware/services that reduce noise; `lat.md/information-programs.md#Professional consultations` describes paid, lagged, noisy specialist replies; `lat.md/information-programs.md#Physical letters and light triage` describes arrival-day mail that is opened, flagged and routed to an existing tool; `lat.md/information-programs.md#Advice and rumours` requires that paid advice cannot reveal ground truth.

## What works now

- Every investment tool is exposed and mutates real state on seed 1:
  - `buy_sensor {sensorId:'soil_moisture_probe'}` → OK, cost 2,400¢, stored installed sensor with `noiseMultiplier 0.62` (`src/farmbench/engine/info-sensors.ts#SENSOR_CATALOG`, `#createInstalledSensor`).
  - `subscribe {subscriptionId:'agronomy_service'}` → OK, cost 42,000¢, `noiseMultiplier 0.65`, covers `crop_consultant` (`src/farmbench/engine/info-subscriptions.ts#SUBSCRIPTION_CATALOG`).
  - `manage_consultation {action:'request', specialistId:'agronomist'}` → OK, cost 15,000¢, reply day 4 (`src/farmbench/engine/consultation.ts#requestConsultation`).
  - `manage_mail {action:'receive'}` → OK, five seeded arrivals with required actions.
- **Noise measurably falls.** A fresh seed-1 comparison: `get_advice topic=price source=crop_consultant` with no hardware gave `observationFidelity 1`, `error 59.4`; with `market_terminal` + `market_news` and `source=market_analyst` it gave `fidelity 0.455`, `error 0.83`. `src/farmbench/tools/registry/info-advice.ts:151-186` folds `sensorNoiseMultiplier` and `adviceSubscriptionMultiplier` into `fidelityMultiplier`.
- **Scouting now benefits too.** `scout_field` folds `scoutingSensorMultiplier` and `scoutingSubscriptionMultiplier` into its ±12% noise (`src/farmbench/tools/registry/field-work.ts:530-548`), closing v2's residual.
- **Hidden truth stays hidden.** `adviceObservation` computes truth but `get_advice` strips it before publishing (`info-advice.ts:185-186`); probe keys contained no `truth`.
- **Consultation replies are noisy suggestions, not truth.** After six day-ends, `manage_consultation action=status` returned a resolved request with `confidence 0.539` and `suggestion:"seek_second_opinion…"` (`src/farmbench/engine/consultation.ts#advanceConsultationNight`).
- Information capital is no longer a pure scoring loss: `NavBreakdown` now has `sensors?` and `automationAssets?` buckets with `sensorCapitalCents` (`src/farmbench/engine/scoring.ts:32-48,140,247-264`), closing v2's NEW-1.

## What is broken or missing now

- **Mail routing is still notice-only (PA-18, Medium).** The engine gained `letterDispatchRequest` and an optional dispatcher parameter on `routeLetter` (`src/farmbench/engine/letters.ts:244-304`), but the tool calls `routeLetter(state, letterId, toolName)` with no dispatcher (`src/farmbench/tools/registry/letters.ts:104-119`). Triage records `routedTo`; it never invokes `test_forage`, `file_log_entry`, etc. `lat.md/information-programs.md#Physical letters and light triage` still claims routing invokes a tool.
- **Bias/conflict quality is still dead at the tool surface (PA-17 residual).** `adviceBiasScore` and `adviceConflictDiscount` are now called by `adviceQualityMultiplier` (`src/farmbench/engine/info-network.ts:337-348`), but that helper has no callers, so `get_advice` still uses only sensor × subscription fidelity.
- **Absolute error is published (PA-1 residual).** `observation.error` (magnitude of error versus truth) is returned. It is not raw truth, but leaks its magnitude.
- **Letters alerts are unactionable (PA-12 residual).** Seed-1 observation alerts were bare `"Unrouted letter: …"` messages with no `enablingTool`.

## Exact fixes

1. **PA-18:** pass a dispatcher into `routeLetter` from `src/farmbench/tools/registry/letters.ts:107`, e.g. a callback that calls `letterDispatchRequest(letter, toolName)` and invokes the named tool through the session dispatcher; keep the returned state. Alternatively reword `lat.md/information-programs.md#Physical letters and light triage` to "records routing intent only".
2. **PA-17 residual:** multiply `adviceQualityMultiplier(source.id)` into `fidelityMultiplier` at `src/farmbench/tools/registry/info-advice.ts:161-165`, or delete the helper and correct `lat.md/information-programs.md#Advice and rumours`.
3. **PA-1 residual:** round or omit `observation.error` in the destructuring at `info-advice.ts:185-186`; add a full-observability envelope regression that fails if `truth` or raw `error` keys appear.
4. **PA-12 residual:** add `enablingTool: 'manage_mail'` (action `open`/`route`) to `lettersAlerts` output.
