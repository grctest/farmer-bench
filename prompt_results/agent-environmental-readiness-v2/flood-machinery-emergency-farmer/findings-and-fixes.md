# Findings and fixes — flood-machinery emergency farmer

Severity-ranked from an original source re-analysis of the current tree. No runtime probes (`bun` unavailable); no live model provider used. Profit evidence is the committed `docs/reference/scripted-year-baseline.json`.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-48-01 | High | Flood is a catalog-probability event with no floodwater state; no rain-driven inundation. | 1, 2 |
| F-48-02 | High | `CALIBRATED_EXTREMES.major_flood` bands and `EVENT_MAGNITUDES.flood`/`eventMagnitude` are dead; severity uses a fixed mapping. | 2, 5, 6 |
| F-48-03 | Medium-High | No mitigation-vs-neglect NAV counterfactual; `flood_response` driver only raises shock frequency. | 7 |
| F-48-04 | Medium | No pre-flood risk/floodwater/at-risk asset observation; incident alerts only after onset. | 1 |
| F-48-05 | Medium | Nightly loss is one-shot then locked; `lossPerDayCents` is not per day. | 5 |
| F-48-06 | Low | Flood actions protect all assets blanket-style; no flood-specific cold-store action or flag. | 4, 6 |

---

## F-48-01 — High — flood decoupled from weather

- **Evidence:** `src/farmbench/engine/events.ts:246-285` triggers flood from `definition.annual_probability` with no weather input; `gammaPrecipMm` is used only in `weather.ts#dailyWeather:348-353`. No floodwater/inundation field exists in `FarmState` (`src/farmbench/engine/state/types.ts`).
- **Why it blocks:** an agent cannot watch flood-producing extremes and act before damage; the persona's early-warning edge is unavailable.
- **Fix:** add a bounded 48-hour rain accumulator on the `weather` stream, gate/scale flood onset with it, and surface `floodwaterMm` in observation.

## F-48-02 — High — calibrated extremes and magnitude tables dead

- **Evidence:** `src/farmbench/engine/calibrated-weather.ts:282-356` defines `CALIBRATED_EXTREMES` with `major_flood` bands; `extremeEnabled` is used only for heat-dome arming (`events.ts:183-193`) and a display flag (`tools/registry/events.ts:118`). `src/farmbench/engine/events-breadth.ts:15,57` defines `EVENT_MAGNITUDES`/`eventMagnitude` with no production callers. Live severity uses `eventSeverityMagnitude`'s fixed 0.4/0.7/1 mapping (`events.ts:80-97`).
- **Why it blocks:** published flood severity bands never price damage, so the agent's risk model cannot be grounded in calibrated data.
- **Fix:** use `extremeAnnualProbability('major_flood')`, `extremeSeverityMidpoint(...)` and `eventMagnitude('flood', severity)` as the single severity authority for flood onset, incident loss and `applyFloodAssetExposure`.

## F-48-03 — Medium-High — no mitigation counterfactual

- **Evidence:** `src/farmbench/runner/lifecycle-drivers.ts:708-712` sets only `shockFrequencyMultiplier: 2` for `flood_response`; the driver never calls `respond_to_incident` (`:813-829`). `scenario-library.ts:201-206` publishes the scenario but no paired band; `ENVIRONMENTAL_LENSES` (`lifecycle-drivers-environmental.ts:6-12`) has no flood lens.
- **Why it blocks:** no evidence that mitigation changes the score; the loop is functional but unproven for profitability.
- **Fix:** add mitigated vs neglected arms with a forced flood on seed 1 and publish `mitigatedNav > neglectedNav` as a reference band.

## F-48-04 — Medium — no pre-flood observation

- **Evidence:** `src/farmbench/engine/observe.ts` has no floodwater/rain-accumulator fields; `incidentAlerts` is wired into observation only after an incident opens (`observe-views.ts:1764`); `noticeEnablingTool` (`observe-alerts.ts:1435`) has no flood-risk code.
- **Why it blocks:** the agent cannot triage assets or pre-open incidents ahead of the water.
- **Fix:** add a `floodRisk`/`floodAlerts()` source to `buildObservation` with `atRiskMachineIds`, `atRiskStructureIds`, `floodwaterMm`, `enablingTool: 'open_incident'`.

## F-48-05 — Medium — one-shot nightly loss

- **Evidence:** `src/farmbench/engine/emergency-response.ts:425-455` guards on `elapsed > deadlineDays`, posts once, sets `status: 'escalated'` and `lossPosted: true`; `profile.lossPerDayCents` is a flat $22k for flood (`:40-53`) scaled by containment (`:429-432`).
- **Why it blocks:** response timing after day 2 has no escalating cost, weakening the "open and mitigate early" incentive for long floods.
- **Fix:** charge each overdue night while open/escalated, expose `daysOverdue`/`nextLossCents` in `incidentAlerts`, and allow late response with published 1.5× cost.

## F-48-06 — Low — blanket protection and no cold-store flood action

- **Evidence:** `src/farmbench/engine/emergency-response.ts:176-195` marks all machines `floodSafe` and all structures `floodProtected`; `coldStore` is written only by `power_outage`'s `check_cold_chain` (`:196-204`). `protectAssetsFromFlood` (`infrastructure-assets.ts:427-455`) supports targeted ids but is not called by the incident handler.
- **Why it blocks:** the agent cannot protect the specific cold store at risk or see cold-chain effects of a flood.
- **Fix:** route flood actions through `protectAssetsFromFlood` with `assetIds` and add a `protect_cold_store` playbook action.

## Resolved since the prior audit

- Floods now auto-open incidents: `createEventSystem` calls `openIncident` on flood/power-outage onset with dedupe and an explicit `INCIDENT_*_OPENED` notice (`events.ts:474-503`). Old F-01 closed.
- Response and settlement now mutate assets: `applyPlaybookAssetEffect` (`emergency-response.ts:171-206`) and nightly `applyFloodAssetExposure` (`events.ts:540-559`, `infrastructure-assets.ts:461-509`). Old F-02 closed.
- Containment is partial (`emergency-response.ts:160-168,429-432`) and late response is allowed on `escalated` (`:328-335`). Old F-05/F-07 substantially closed.
- Playbook ids appear in tool descriptions and results (`tools/registry/emergency-response.ts:50-51`; `emergency-response.ts:309,397`). Old F-06 closed.
- `incidentAlerts` (with `enablingTool`) is wired into `buildObservation` (`observe-views.ts:1764`) and protection flags are observable (`:966-972`). Old F-08 partially closed.
- A `flood_response` driver and `flood-response-year` scenario now exist (`lifecycle-drivers.ts:228-233`, `scenario-library.ts:201-206`). Old F-09 partially closed.

## Recommended fix order

1. F-48-01, F-48-02 — make floodwater weather-driven and make the calibrated bands the severity authority; without this the hazard is unmeasurable and unpriced.
2. F-48-04 — expose pre-flood risk and at-risk assets so the agent can act before onset.
3. F-48-05, F-48-06 — progressive/discoverable mitigation and targeted cold-store protection.
4. F-48-03 — publish a mitigated-vs-neglected NAV counterfactual and re-probe with `--seed 1`.
