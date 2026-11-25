# Findings and fixes — heat-dome extreme farmer

Original v2 source audit. All section-4 symbols were opened in the current tree and callers traced; runtime dispatcher probes were blocked by injected `EIO reading src/**` faults on every Bun binary, so behavioral conclusions are source-verified and profit uses the committed reference artifact. No live model provider was invoked.

## Summary table

| ID | Severity | Finding | Stages |
|---|---|---|---|
| TD-01 | **High** | Dome impact band `cornPollinationLossPerDay` is reporting-only; `extremeSeverityMidpoint`/`eventMagnitude` never reach crop quality or settlement. | 4, 6 |
| TD-02 | **High** | 5-day ≥35 °C trigger is physically rare: base summer tMax 28–30 °C, spikes 5 %/day independent; needs a heat/drought regime, so seed-level firing unlikely. | 3 |
| TD-03 | **High** | No seeded dome-vs-control NAV proof; `heat_dome_response` doubles a shock multiplier the dome draw ignores; seed 1 unprofitable. | 7 |
| TD-04 | Medium-High | `compoundFactor` is computed/persisted/exposed but not applied to crop loss for a dome; dome not in storm sets; no heat compound campaign. | 5 |
| TD-05 | Medium-High | No dome-keyed crop indemnity/assistance; `eventLossCents` and aid/prevented-planting lists key `heat_wave`, not `heat_dome`. | 6 |
| TD-06 | Medium | Extreme pack not exposed as a documented run/CLI selection; stale tool description and fallback schema keys (`get_climate` absent, `eventId` missing). | 1, 2 |
| TD-07 | Low | `get_climate` description still says year zero is neutral although `climateRegimeForYear` now draws a real regime. | 1 |
| TD-08 | Info (works) | Catalogued dome, calibrated probability/pack/trigger, 6-day event, outlook tool, real regime in year zero, observed active events, heat→bushels→NAV, flagged reference profit. | 1–6 |

## TD-01 — High — calibrated dome impact band never reaches crops

- **Evidence:** `CALIBRATED_EXTREMES.heat_dome` band `[0.05,0.1]` (`calibrated-weather.ts:311-320`); `extremeSeverityMidpoint` callers are `registry/events.ts:134` (read tool) and `scripts/calibration-report.ts`. `events-breadth.ts#EVENT_MAGNITUDES.heat_dome` (`:20`) and `eventMagnitude` are not read by agronomy; `eventLossCents` (`events.ts:363`, `non-crop-insurance.ts:499`) applies only to fire/machinery. Crop loss instead comes from `floweringHeatYieldFactor` (`agronomy.ts:1033-1038,1204-1208`) keyed to temperature, and the dome does not alter weather when active. [[lat.md/events-markets#Events]]
- **Why it blocks:** the persona's premise — calibrated magnitude bands reshaping yield — is reporting-only; a dome record by itself changes no bushels.
- **Fix:** when a dome is active and the stand is flowering, clamp per-day grain-set loss to the published midpoint/band inside `agronomy.ts:1022-1038`, accumulate `domePollinationLossPct` into `cumulativeQuality`, route `eventMagnitude` into the same fold, and assert a seeded dome reduces bushels versus a temperature-matched control.

## TD-02 — High — trigger rarely reachable

- **Evidence:** `HEAT_DOME_TRIGGER_TEMP_C = 35`, required streak 5 (`events.ts:154-180`), fired at Night when `hotDayStreak === 5` and armed (`:263-268`). July tMax normal 30 °C (`weather.ts:156-173`), persistence max ~3.9 °C (`:1373-1395`), noise ±1 °C (`:334`), heat spikes +5–9 °C at 5 %/day independent (`:1031-1046`). Five consecutive ≥35 °C days need consecutive spikes or a heat/drought regime (`applyClimateRegime:995-1017`; `regimes.json` heat p=0.08, drought p=0.12). [[lat.md/weather#Daily weather]]
- **Why it blocks:** on an ordinary fixed seed the dome may never fire, so the strategy cannot be exercised or rewarded; seed-1 firing is unverified because runtime probes are blocked.
- **Fix:** widen the trigger to a calibrated band (e.g. 4-of-5 days ≥35 °C) or raise heat variability, apply the dome-frequency knob to arming, and add a seeded hot-regime assertion that exactly one ≥20-tick dome fires.

## TD-03 — High — weak driver, no NAV proof, seed 1 unprofitable

- **Evidence:** `runner/lifecycle-drivers.ts:694-698` sets `shockFrequencyMultiplier: 2` for `heat_dome_response`, but `events.ts:239-253` uses `extremeAnnualProbability('heat_dome')` for the dome and applies the multiplier only to other events. Scenario `heat-dome-response-year` (`scenario-library.ts:177-183`) and band `0.3–3` (`:378-382`) are not a dome-vs-control counterfactual. `docs/reference/scripted-year-baseline.json` seed 1 −470,673 / `profitable:false`. [[lat.md/runner-scripts#Lifecycle drivers]]
- **Why it blocks:** the shipped driver does not raise dome incidence, the band cannot distinguish dome-aware play, and the example seed is unprofitable.
- **Fix:** plumb a pack/frequency knob into `heatDomeArmedForYear`, add a seeded dome-vs-control NAV counterfactual with a tighter band, and rebalance seed-1 economics or publish a calibrated-seed floor.

## TD-04 — Medium-High — compounding not applied to dome crop loss

- **Evidence:** `compoundEventFactor` is called and stored (`events.ts:348-357`), `eventSeverityMagnitude` uses it for storm outage/damage and market shocks (`events.ts:88-97,504-538`; `market-system.ts:172`), and it is exposed (`observe-views.ts:926-933`). Heat dome is absent from `STORM_OUTAGE_EVENT_IDS`/`STORM_DAMAGE_EVENT_IDS` (`events.ts:63-76`) and agronomy's event reads ignore `compoundFactor` (`crop-zones.ts#activeEventSeverity:1132-1147`). [[lat.md/weather#Climate regimes]]
- **Why it blocks:** overlapping dome + drought does not amplify crop loss; compounding is observation-only for this persona.
- **Fix:** multiply a bounded compound factor into crop quality when a dome overlaps other hazards, include the dome in relevant storm-damage sets, and ship a heat-dome compound campaign with an observed applied factor.

## TD-05 — Medium-High — no dome-keyed crop assistance

- **Evidence:** `DISASTER_AID_KINDS`/`FORAGE_DISASTER_EVENTS` include `heat_wave` (`disaster-aid.ts:7-19`), `PREVENTED_PLANTING_EVENT_IDS` includes `heat_wave` (`insurance-engine.ts:28-36`), but neither includes `heat_dome`; `eventLossCents` is called only for fire and machinery claims. [[lat.md/information-programs#Insurance]]
- **Why it blocks:** the persona's "disaster assistance where applicable" clause has no applicable dome program; a heat-blasted standing crop cannot claim a dome loss.
- **Fix:** add a state-derived heat-yield indemnity keyed to `heat_dome` (72-hour notice, measured stand loss, engine-derived amount), and key aid/prevented-planting lists to the dome id where applicable.

## TD-06 — Medium — pack/selection and schema exposure gaps

- **Evidence:** `enabledExtremePack` is read from state/runConfig with a default (`events.ts:242-245`; `weather.ts#createClimateSystem:944-965`) but is not a documented CLI/run-scenario flag; `get_climate` is registered but absent from `input-schema-fallbacks.json`; `get_extreme_outlook`'s fallback keys `['action','fieldId','field_id']` omit its `eventId` argument (`registry/events.ts:103`). [[lat.md/tool-domains#Schema fallbacks]]
- **Why it blocks:** native tool-callers cannot fully express the climate/event reads, and an agent cannot opt the dome pack on/off through the public surface.
- **Fix:** expose `enabledExtremePack` in run config/CLI/scenarios, add `get_climate` to the fallback JSON, and add `eventId` to `get_extreme_outlook`'s keys.

## TD-07 — Low — stale tool contract

- **Evidence:** `registry/advanced-systems.ts:1675-1677` says `get_climate` returns an empty regime in year zero, but `weather.ts#climateRegimeForYear:710-740` and `#advanceClimateState:890-934` now draw a real catalog-backed regime in year zero.
- **Why it blocks:** an agent may discount the climate outlook as empty when it is populated.
- **Fix:** update the description to state that year zero reports a real regime.

## TD-08 — Info (verified working, no fix required)

- Real catalogued dome with calibrated bands, 1-in-6 probability and enabled pack: `calibrated-weather.ts:311-379`, `catalog/data/events/events.json` `heat_dome` row.
- Temperature trigger and 24-tick (6-day) event: `events.ts:154-193,242-312`; campaign alias `heat_wave → heat_dome` at `:221`.
- `get_extreme_outlook`/`get_disaster_campaign` tools and `weather.heatDome`/`climate` observation: `registry/events.ts:91-198`, `observe-views.ts:989-1051`, `observe.ts:925-942`.
- Year-zero climate regime is real: `weather.ts:710-740,890-934`.
- Heat curve is wired and heat-killed stands are replantable; bushels→lot→cash→NAV intact: `agronomy.ts:1022-1136`, `crop-completion.ts:815-868`, `scoring.ts#scoreFarmRun:718`.
- Profitability flags verified bidirectionally with a published floor: `scripts/check-reference-year.ts:12-55`; seed 1 still unprofitable (TD-03).

## Resolved since the prior audit (verified in current source)

- `CALIBRATED_EXTREMES.heat_dome` and all three extreme helpers now have production callers: `events.ts:8-9,188-191,247-249`; `registry/events.ts:4-6,118-137` (prior audit found them test-only).
- A real `heat_dome` catalog row exists with trigger `temperature`, 0.1667 probability and 24 ticks (prior audit found only generic `heat_wave`).
- Year-zero climate is no longer forced neutral: `weather.ts#climateRegimeForYear:710-740`, `#advanceClimateState:890-934` (prior audit found `yearIndex === 0 → 'neutral'`).
- `compoundEventFactor` is computed and persisted on events, and `eventSeverityMagnitude` applies it to storms/markets: `events.ts:88-97,348-357` (prior audit found it a listed unused export).
- `get_extreme_outlook` and `get_disaster_campaign` provide trigger/interval/band/arming reads: `registry/events.ts:91-198`.
- `EVENT_MAGNITUDES` now includes `heat_dome`: `events-breadth.ts:20`.
- Profitability flags are bidirectionally checked with a published floor: `scripts/check-reference-year.ts:12-55`; seed 1 remains unprofitable (TD-03).

## Recommended fix order

1. **TD-01** — make the calibrated dome band authoritative in crop settlement; without it the catalogued extreme remains a notice.
2. **TD-02** — make the trigger reachable on a representative seed and add a seeded firing assertion.
3. **TD-03** — fix the `heat_dome_response` driver to raise dome incidence and publish a dome-vs-control NAV counterfactual.
4. **TD-04, TD-05** — apply compounding to crop loss and add the dome-keyed assistance path.
5. **TD-06, TD-07** — expose the pack/selection and schema keys and correct the stale tool description; preserve TD-08 as the regression baseline.
