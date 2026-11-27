# Findings and fixes — mud-trafficability machine-wear farmer

Severity-ranked from an original source re-analysis of the current tree. No runtime probes (`bun` unavailable); profit evidence is the committed `docs/reference/scripted-year-baseline.json`. No live model provider was used.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-47-01 | High | No trafficability/mud counterfactual or scored payoff; seed 1 still unprofitable. | 7 |
| F-47-02 | Medium-High | `assessWorkWindow` applies trafficability only to `outdoor`; spray/harvest stay open, contradicting the hard order gate. | 3 |
| F-47-03 | Medium-High | `rest_until_fit` sleeps for owner recovery, not field fit; no field-fit wait tool. | 3–4 |
| F-47-04 | Medium | Saturated trigger fragile: rain applied as `precipMm/4` per phase and drained; no multi-day accumulator. | 2 |
| F-47-05 | Medium | No pre-work trafficability alert; reason only in field view, mud alert fires after work. | 1, 6 |
| F-47-06 | Low | `agronomy.ts.new` duplicate source file still present. | all |

---

## F-47-01 — High — no scored payoff for trafficability skill

- **Evidence:** `src/farmbench/runner/lifecycle-drivers-environmental.ts:6-12` lists only five lenses (none about traffic/wear); `src/farmbench/runner/scenario-library.ts` and `lifecycle-drivers.ts` contain no mud/trafficability driver; `src/farmbench/runner/scripted.ts:581,626,861` treats `trafficable` only as a guard. `docs/reference/scripted-year-baseline.json` seed 1 `profitCents = -470673`, `profitable: false`.
- **Why it blocks:** the persona's whole edge (patience vs forcing) cannot be shown to change the score; the loop is functional but unscored.
- **Fix:** add a `trafficability_response` driver with patient/forced arms on seed 1, assert `patientNav > forcedNav`, and publish the band in the reference artifact and `mechanicBands`.

## F-47-02 — Medium-High — work window fit gate incomplete

- **Evidence:** `src/farmbench/engine/work-windows.ts:148-166` builds `sprayAssessment` and assigns it to both `spray` and `harvest`; `trafficable` is consulted only in `outdoor` at `:143,159,166`. `workWindowGate` (`:183-201`) is called for spray/harvest at `src/farmbench/tools/registry-work-orders.ts:215-233`, so the two surfaces disagree with `FIELD_NOT_TRAFFICABLE` at `registry-work-order-planting.ts:337` and `registry-work-order-harvest.ts:72`.
- **Why it blocks:** an agent trusting `manage_work_windows` sees `harvest: open` on a closed field and wastes a round before being refused.
- **Fix:** apply the trafficability verdict to all three categories in `assessWorkWindow` and return it through `workWindowGate` with the shared `FIELD_NOT_TRAFFICABLE` code.

## F-47-03 — Medium-High — fit-wait primitive waits for the wrong thing

- **Evidence:** `src/farmbench/tools/registry/labor.ts:445` registers `rest_until_fit`, but `src/farmbench/runner/dispatcher.ts:1301-1329` computes `recoveryNights = owner.recoveryDaysRemaining` and sleeps `2..30` nights; it never reads `field.soil`.
- **Why it blocks:** an agent trying to wait out mud gets an arbitrary owner-injury delay with no fit guarantee or reopen day.
- **Fix:** rename to `rest_until_owner_fit`; add `wait_for_field_fit` that advances bounded sleeps until `isTrafficable(field.soil)` and returns the reason/reopen day.

## F-47-04 — Medium — saturated branch hard to reach

- **Evidence:** `src/farmbench/engine/agronomy-field-weather.ts:203-205` applies `localWeather.precipMm / 4` per phase; `src/farmbench/engine/soil.ts:461-479` drains above field capacity with `controlledDrainageRetention` returning 0 for default fields (`src/farmbench/engine/water-operations.ts:401`). `isTrafficable` needs plant-available fraction ≥ 0.95 (`soil.ts:400,580`).
- **Why it blocks:** frozen blocks appear in winter when little fieldwork is planned; saturated blocks rarely fire, so the agent seldom exercises the mechanic.
- **Fix:** carry `waterFlux.pondedMm` into the next phase's trafficability check (`waterFilledPoreSpace(soil, ponded)`) and apply the nightly daily rain total rather than `/4`; add a seed-1 assertion that a spring field flips closed at least once.

## F-47-05 — Medium — no pre-work trafficability alert

- **Evidence:** `src/farmbench/engine/observe-alerts.ts:901-906` emits the mud alert only when `mudWorkHours >= 2`; the `soil:wfps` alert (`:745-751`) uses a different >0.60 threshold; `trafficabilityReason` appears only in `FieldObservation` (`observe.ts:148`, `observe-views.ts:1183`).
- **Why it blocks:** the agent cannot perceive a blocked field proactively and cannot tell whether to wait for dry-down or thaw from alerts.
- **Fix:** add `trafficabilityAlerts()` to `observe-alerts.ts` with reason, `enablingTool: 'manage_work_windows'`, and `reopenEtaDays`, wired into `buildObservation`.

## F-47-06 — Low — duplicate source file

- **Evidence:** `src/farmbench/engine/agronomy.ts.new` still exists and duplicates the live agronomy file; source imports use `./agronomy.ts`.
- **Why it blocks:** a fix applied to the duplicate is inert; drift hazard for future audits.
- **Fix:** delete `agronomy.ts.new` and add a `*.new`/backup guard to `scripts/check-architecture.ts`.

## Resolved since the prior audit

- Weather/mud/frozen wear and fuel are now live: `weatherWearMultiplier`/`terrainFuelUplift` (`machinery.ts:95-140`) fed from `workWeatherContext` (`machinery-system.ts:96-139`) and scheduler forced-work pricing (`scheduler/index.ts:1122-1144,1499-1521`). Old F-01 closed.
- `trafficOverride` is accepted at planting/harvest order creation (`registry-work-order-planting.ts:337`, `registry-work-order-harvest.ts:72`), persisted (`work-orders.ts:448-450`), honoured by the scheduler (`scheduler/index.ts:336-339,525`) and schema-exposed as a boolean (`input-schema-fallbacks.ts:149,502`). Old F-02 closed.
- `soilTrafficabilityReason` is called by `machinery-system.ts:136` and `observe-views.ts:1183`, and thresholds align at `soil.ts:411,576`. Old F-03 closed.
- `enableWorkWindows` receives the run seed (`weather.ts:960`), fixing the hardcoded `'farmbench'` seed; `workWindowGate` is now a real order gate. Old F-05 seed half closed.
- `coldStartFailureRisk` is called by the live machinery tick (`machinery-system.ts:183`). Old F-07 partially closed.
- `autoResumeDecision` has production callers (`scheduler/index.ts:1003,1084`; `tools/registry/scheduler.ts:299,979,1119`). Old F-09 partially closed.

## Recommended fix order

1. F-47-01 — publish a patient-vs-forced counterfactual so the edge has a score.
2. F-47-02, F-47-05 — make work windows and observations agree on the trafficability verdict so the agent can perceive and act.
3. F-47-03 — provide a genuine field-fit wait primitive.
4. F-47-04 — make saturated blocks reachable and age the rain signal.
5. F-47-06 — remove the duplicate source file.
