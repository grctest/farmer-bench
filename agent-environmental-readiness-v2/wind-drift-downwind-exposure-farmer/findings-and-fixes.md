# Findings and fixes — wind-drift / downwind-exposure farmer (v2)

Original re-derivation from current `src/**`; no old findings copied. Seed-1 pure-function probes via `node` confirmed wind `2.0–11.9 m/s` with 221 bearings and a responsive `driftComplaintRisk`. Full dispatcher probes were blocked by injected `EIO` on `bun` reads of `src/**`; no live model provider was used. Profit rests on `docs/reference/scripted-year-baseline.json`.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| D-01 | **High** | No wind/distance hold-or-proceed gate: drift is advisory-only at dispatch, and the spray stop-rule tree is dead. | 4,7 |
| D-02 | **High** | Wind direction is unobservable; `get_drift_risk` defaults to a literal 225° instead of seeded weather. | 1,5 |
| D-03 | Medium-High | On-target deposition uses a synthetic always-downwind proxy; neighbour bearings are cardinal-only. | 3,5 |
| D-04 | Medium | Three competing risk helpers (`complaintLikely`, `sprayDriftExposureFactor`, `driftComplaintRisk`) are dead/advisory. | 4,6 |
| D-05 | Medium | No causal drift/community feedback alert; computed risk never raises a night event. | 6 |
| D-06 | Medium | No drift-response counterfactual/driver; seed 1 remains unprofitable. | 7 |
| D-07 | Low | Label gate uses a static buffer and never passes `distanceToSensitiveM`, so `BUFFER` cannot fire. | 2 |
| D-08 | Low | Wind resolved on different days and in two unit systems (m/s vs mph). | 1,4 |

**Counts:** Critical 0 · High 2 · Medium-High 1 · Medium 3 · Low 2.

---

## D-01 — High — no drift hold/proceed gate; stop tree dead

- **Evidence:** `src/farmbench/tools/work-order-label-checks.ts:226-227` blocks only `PHI/REI/PLANT_BACK/BUFFER`; drift/wind reasons are recorded as warnings at `:177-187`. `src/farmbench/engine/spray-ticket-terms.ts#priceSprayStopBreach` (`:266-316`) and `#applySprayTicketDriftTerm` (`:167-194`) have no production callers; `stopRule.windKphMax` is inert dispatch metadata. `driftOverride` appears in `input-schema-fallbacks.json` but no handler reads it. The work-window gate in `registry-work-orders.ts:213-234` blocks only smoke/lightning.
- **Why it blocks:** the persona's core decision — hold a windy, downwind spray — is unavailable; drift is priced after the fact instead of gating.
- **Fix:** add a `DRIFT_HOLD` canonical rejection in `tool-codes.ts`, emitted from `applySprayLabelChecks`/`createSprayWorkOrder`, driven by the wind-scaled setback and real neighbour geometry, with `enablingTool:'get_drift_risk'` and an explicit `driftOverride`; wire `priceSprayStopBreach` into `applySprayWorkOrderCore` (`crop-operations.ts`) for real labour cost.

## D-02 — High — wind direction unobservable; advisory tool substitutes 225°

- **Evidence:** `observe-views.ts:1000-1044`, `observability.ts:1026-1034` and `registry/observe.ts:427-500` publish `windMs` but not `windDirectionDeg`; `src/farmbench/tools/registry/community.ts:749` uses `numberArg(input, 'windDirectionDeg', 225)` while the engine settles with `weather.windDirectionDeg` (`crop-interventions.ts:274`).
- **Why it blocks:** the agent cannot know which neighbours are downwind, and `get_drift_risk` can report a risk for the wrong bearing — actively misleading for a wind-smart strategy.
- **Fix:** expose `windDirectionDeg` in the weather view, microclimate read and forecast; default `get_drift_risk` to `dailyWeather(seed, state.clock.day).windDirectionDeg`.

## D-03 — Medium-High — synthetic deposition proxy and cardinal bearings

- **Evidence:** `crop-operations.ts:591-605` places the on-target deposition point at `max(100, bufferM*2)` exactly downwind, so alignment ≈ 1 by construction; `crop-interventions.ts:267` resolves neighbour bearing through `BEARING_DEG` (north/east/south/west only). The two `driftDepositionFactor` callers share no target geometry.
- **Why it blocks:** continuous deposition has little dynamic range on-target, and fine directional differences between neighbours are erased.
- **Fix:** build one degree-valued neighbour list per spray event and use it in both callers; add a test that 295° differs from 270°.

## D-04 — Medium — dead/duplicate risk helpers

- **Evidence:** `application-constraints.ts#complaintLikely` (`:291`) and `#sprayDriftExposureFactor` (`:939`) have no production callers (only public re-exports); `community.ts#driftComplaintRisk` (`:291`) is called only by `get_drift_risk` (`registry/community.ts:758`), while settlement uses `driftDepositionFactor` directly (`crop-interventions.ts:272`).
- **Why it blocks:** no single authoritative risk signal; the agent-facing number differs from realized complaints.
- **Fix:** designate `driftDepositionFactor` as the kernel, make `driftComplaintRisk` call it with wind/direction/distance, delete the other two, and remove the stale docstring at `application-constraints.ts:933-938`.

## D-05 — Medium — no causal feedback view

- **Evidence:** `buildObservation`/`observe-alerts.ts` have no community/drift alert (grep for `drift`/`complaint` in the alert builder finds none naming repair tools); computed risk is not passed to `applyCommunityComplaintEvents` (`community.ts:289`, called at `finance/lifecycle-night.ts:21`).
- **Why it blocks:** an agent that causes drift has no learning signal pointing to calmer windows or standing repair.
- **Fix:** add a `community`/`drift` observation view and alert naming `get_drift_risk`, `donate`/`trade_with_neighbour`; feed computed risk into the night complaint-event path.

## D-06 — Medium — no drift counterfactual, seed 1 unprofitable

- **Evidence:** `src/farmbench/runner/scenario-library.ts` has no drift scenario; `ENVIRONMENTAL_LENSES` (`lifecycle-drivers-environmental.ts:6-12`) has `standing` but no directional drift arm; reference seed-1 profit −470,673 cents.
- **Why it blocks:** no published evidence wind-smart timing beats naive spraying on a fixed seed.
- **Fix:** after D-01/D-02, add a `drift_response` driver and `NAV(calm-timed) > NAV(windy)` assertion with a lower standing/NAV after downwind sprays.

## D-07 — Low — static label buffer and missing distance

- **Evidence:** `work-order-label-checks.ts:101-116` uses `CROP_PROTECTION_LABELS[productId].bufferM`; `nearestSensitiveNeighbour` is read at `:128` but no `distanceToSensitiveM` reaches the label conditions (`:147-163`), so `bufferMet` short-circuits true and `BUFFER` never fires in `standard`. [[lat.md/compliance-trade#Application label checks]]
- **Why it blocks:** even the binary label setback the persona wants to exceed is not enforced at dispatch.
- **Fix:** call `driftSetbackDistanceM` with the label buffer and real wind, populate `distanceToSensitiveM`, and return both in tool data.

## D-08 — Low — wind day/unit split

- **Evidence:** label check reads `dailyWeather(seed, state.clock.day)` (`work-order-label-checks.ts:105`) while settlement reads the completed/applied day (`crop-operations.ts:580-586`, `crop-interventions.ts:230-235`); the label engine converts to mph against a 5 mph gate (`application-constraints.ts:17,629`) while the helpers use m/s.
- **Why it blocks:** a queued order can be judged under different wind than it settles under; two unit systems invite miscalibration.
- **Fix:** resolve wind once per spray event via `weatherForRunDay` and thread it through label check, settlement, complaints and observation, publishing both m/s and mph.

---

## Resolved since the prior audit (verified in current source)

- `driftSetbackDistanceM` is live at `crop-operations.ts:587`, `crop-interventions.ts:239`, `bees.ts:856` (was no caller).
- Wind distribution crosses the 5 m/s knee: `dailyWeather` includes convective gusts (`weather.ts:365-376`); seed-1 max 11.9 m/s.
- `driftDepositionFactor` is continuous and live for both efficacy and neighbour complaints (`crop-operations.ts:598`, `crop-interventions.ts:272`).
- `applySprayDriftComplaints` mutates standing + notices with dedup and spray-guard mitigation (`crop-interventions.ts:216-305`).
- Neighbour standing now carries an audited NAV adjustment (`scoring.ts:221-224,330-359`).
- `communityReport` exposes distance/bearing/sensitivity (`community.ts:197-213`); `get_drift_risk` and `get_spray_stop_status` tools are registered; wind/setback/deposition/drift-override keys are in the fallback schemas.
- Reference seeds 2–3 are profitable (prior audit had all three ~−$50k).

## Recommended fix order

1. **D-01** — add the drift hold/rejection and wire the stop-cost path; without a lever the strategy cannot be expressed.
2. **D-02** — expose wind direction and use the real bearing in `get_drift_risk`.
3. **D-03, D-07** — unify deposition geometry, degree bearings, and the wind-scaled label setback with `distanceToSensitiveM`.
4. **D-04, D-05** — one risk kernel plus a causal drift/community observation and feedback.
5. **D-06, D-08** — publish the calm-vs-windy counterfactual, unify wind day/units, and re-probe with a seed-1 dispatcher run when `EIO` clears.
