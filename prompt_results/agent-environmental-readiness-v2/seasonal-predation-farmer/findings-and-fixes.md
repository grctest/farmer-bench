# Findings and fixes

Re-derived on 2026-12-28 for `prompts/environmental-prompts/30-seasonal-predation-farmer.md`.

Evidence classes: `source-verified` (code/lat.md reads) and `runtime-probed` (fixed-seed engine/tool probes; see [verification.md](verification.md)).

## F1 — High — Confinement / night shelter does nothing to the predation seam

- **Where:** `src/farmbench/engine/predation.ts#predationRisk`; `src/farmbench/engine/housing.ts#HOUSING_GUIDE_MATRIX` (`predationTakeSharePerNight`); `src/farmbench/engine/observe-alerts.ts` line ~2127 (`predation:risk:<herd>`).
- **What:** `predationRisk` never reads `herd.housing`, `herd.shelterKind`, `herd.housingId` or `herd.predatorProofed`. A herd in confinement has the same nightly probability as the same herd on range (probe P2 day 90: 1.403% both). `HOUSING_GUIDE_MATRIX.predationTakeSharePerNight` (0 for confinement) is declared but never consumed anywhere in `src/`. The observation alert tells the agent to "move to a barn or install controls" with `enablingTool: move_herd`, but moving to a barn is a no-op for the seam.
- **Evidence:** probe P2 (`rangeRisk === confinedRisk === 0.01403`); `rg predationTakeSharePerNight` returns only the matrix declaration and the interface.
- **Fix:** compute a housing factor in `predationRisk` from `herd.housing`/`herd.shelterKind` (barn/confined → 0 or a large reduction; pasture → matrix value) and multiply into the returned probability; align `HOUSING_GUIDE_MATRIX` and the alert text with the engine. Retarget the alert enabling tool to `manage_predation action=install` when housing is already confined.
- **Test:** `predationRisk` for `housing: 'confined'` < `housing: 'range'`; alert no longer advertises a no-op move.

## F2 — High — Guarding is economically irrational on the default flock

- **Where:** `src/farmbench/engine/predation.ts#PREDATOR_CONTROLS`, `#BARN_HYGIENE_COST_CENTS`; `src/farmbench/engine/scenario.ts#LIVESTOCK`; `src/farmbench/catalog/data/animals/animals.json` (`guardian_dog` 40,000c).
- **What:** fixed control costs (fence 35,000c, penning 8,000c, lighting 18,000c, trap 10,000c) and 1,200c/round hygiene against a 60-head layer flock worth 48,000c (800c/head) whose expected annual predation loss is ~4,800c. Probe P2: unguarded year loses 6 head (≈4,000c of these are avoided by guarding); the guarded arm spends **75,400c** (controls + 27 hygiene rounds) to save 5 head (4,000c) — net **−71,400c**. Even the cheapest control never repays in a year.
- **Evidence:** probe P2 table (unguarded head 54, value 43,200c, cash 0; guarded head 59, value 47,200c, cash −75,400c).
- **Fix:** scale control and hygiene prices by head count or expected loss; express as per-herd-year subscription; or raise the loss/benefit coefficient so at least the cheapest tier has a positive expected return on the default flock. Re-run the isolated year to confirm guarded NAV > unguarded NAV.
- **Test:** an isolated 365-day test asserting guarded terminal value − costs ≥ unguarded terminal value at seed 1.

## F3 — Medium — Two divergent `predationRiskBand` values

- **Where:** `src/farmbench/tools/registry/foundation.ts` lines ~723–729; `src/farmbench/engine/observe-views.ts` lines ~6546–6555; `src/farmbench/engine/predation.ts#predationRiskBand`.
- **What:** `get_herd_status` derives `predationRiskBand` from the count of historical predation events (`>=3` high, `>=1` medium, else low) while `get_observation` and `manage_predation action=risk` derive it from the seasonal probability. Same field name, opposite meaning.
- **Evidence:** probe P10 day 177 seed 1: observation `'high'`, risk tool `'high'` (2.5%), `get_herd_status` `'low'`.
- **Fix:** in `foundation.ts` replace the event-count block with the shared probability band (call `predationRiskBand(predationRisk(state.seed, herd, state.clock, state).probability * 100)` or read the `predationRiskView` row). Rename the event count to `historicalEvents` and keep it separate.
- **Test:** at a peak day, `get_herd_status` band === `get_observation` band.

## F4 — Medium — Observed risk uses the caller's phase/day, not the Night draw

- **Where:** `src/farmbench/engine/predation.ts#predationRisk` lines ~388–394; `src/farmbench/engine/labor-system.ts#runNightDomainPasses` line 571; `src/farmbench/engine/tick.ts#runTick`.
- **What:** `predationRisk` folds `clock.phase` into `rngPhaseCoordinate(...)` and uses `clock.day`. The night pass runs on the tick that crosses night→morning and `advancePredationNight` reads the *post-advance* `state.clock`. So the risk an agent reads during the day is not the risk the settlement uses.
- **Evidence:** probe P6: 76 of 365 days have a different band between the day read (morning N) and the night authority (morning N+1); day 60 read `fox 1.17% medium` vs night `feral_dog 0.9% low`.
- **Fix:** make the seasonal draw coordinate phase-independent (e.g. `rngPhaseCoordinate(yearIndex, 'night', 'predation', id)`) and pass the night `completedClock` day explicitly into `advancePredationNight`; expose the same predicted value to the observation. Add a test that the predicted band equals the settled probability band.
- **Test:** `predationRisk` read at day N equals the probability used by the night pass for night N across the year.

## F5 — Medium — Realized predation loss is not attributed in observation

- **Where:** `src/farmbench/engine/livestock-tick.ts` lines ~1804–1805 (`predationLossCents`, `realizedLossCents`); `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/observe-alerts.ts` line ~5698.
- **What:** the tick persists the cents but no observation/herd-status field publishes them; attribution only exists inside the `HERD_ATTRITION` notice message. The alert mapping also points `HERD_ATTRITION` at `manage_livestock` even when the driver is predation.
- **Evidence:** runtime probe P10 observation/status keys contain no loss field; `rg realizedLossCents` finds no observe reference.
- **Fix:** add `predationLossCents`, `realizedLossCents` and a rolling 7/30-day loss window to the herd block in `observe-views.ts#projectHerdBlocks` and to `get_herd_status`; map `HERD_ATTRITION` to `manage_predation` when `predationLossCents > 0`.
- **Test:** after a simulated kill, observation exposes the loss cents and the event rows.

## F6 — Medium — 24-event cap freezes predation permanently

- **Where:** `src/farmbench/engine/predation.ts#advancePredationNight` line ~925 and `MAX_PREDATION_EVENTS` (line 118); `src/farmbench/engine/state/invariants-livestock.ts#assertPredationState` (cap 24).
- **What:** once `events.length >= 24` the herd skips every future predation roll; events are never trimmed/aged out. A long-lived herd becomes immune forever.
- **Evidence:** probe P7 three-year run: year 0 = 13 events / 6 kills; year 1 = 24 events / 11 kills; year 2 = no new events, head frozen at 49.
- **Fix:** before the roll, retain only the newest `MAX_PREDATION_EVENTS` records (or drop events older than e.g. 365 days) so the roll always runs; keep the invariant cap on the trimmed array.
- **Test:** a >24-event multi-year loop keeps producing events after the cap.

## F7 — Medium — Seasonal risk is not an alert and enrolment is undiscoverable

- **Where:** `src/farmbench/engine/predation.ts#predationAlerts`; `src/farmbench/tools/registry/predation.ts#predationToolEntries`; `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` (`get_livestock_guide`).
- **What:** `predationAlerts` never reads `riskBand`, so there is no pre-loss warning at peak season; `get_observation` exposes no predation fields and `manage_predation action=risk` returns `risk: []` until the agent guesses to `register`; `NOT_FOUND` replies carry no `enablingTool`; `get_livestock_guide` has no predation section (probe P9: `guide has predation? false`).
- **Evidence:** probe P1 (`obs0.herds[0].predationRiskBand === undefined`, risk `[]`), probe P8 (`hygiene` before register → bare `NOT_FOUND`), probe P9.
- **Fix:** emit a low/medium alert when `predationRiskBand(...) !== 'low'` (include `predatorId`, nightly %, `daysToPeak`, `enablingTool: manage_predation action=risk`); add a `predation` entry to `get_livestock_guide`; return `enablingTool: 'manage_predation action=register'` on `NOT_FOUND` for `install`/`hygiene`/`dispose`/`assign_guardian`; list unregistered herds in `risk`/`status` with `enrolled: false`.
- **Test:** an unregistered run surfaces a risk alert before day 177 and a `register` hint.

## F8 — Medium — Counterfactual lens is a static herd-health proxy

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts` line ~937 (`herdLens('seasonal-predation-farmer', ...)`) and lines ~767–776 (`HEALTHY`/`WEAK`).
- **What:** the lens patches `healthPct`, `valueCents` and `feedReserveValueCents` directly and never touches the predation seam, controls, hygiene, housing or a 365-day horizon. It cannot demonstrate that guarding turns a profit.
- **Evidence:** source read of `herdLens`/`herdTransform` (patches only the first herd), and `HEALTHY`/`WEAK` constants.
- **Fix:** add a predation-specific transform: careful arm registers predation, installs controls, sets `predatorProofed`, keeps bedding ≥90; control arm registers with no controls and drives bedding to 40 / pests to 8; run both over a year and compare head + ledger.
- **Test:** the lens delta equals the isolated year's `guarded − unguarded` terminal value.

## F9 — Low — `daysToPeak` goes negative after the peak

- **Where:** `src/farmbench/engine/predation.ts#predationRiskView` line ~681.
- **What:** `daysToPeak: profile.peakDay - state.clock.day` does not wrap; probe P7 day 300 → `-120`.
- **Fix:** `((profile.peakDay - state.clock.day) % 365 + 365) % 365` and label "days to next peak".

## F10 — Low — `fox_raid` / `wildlife` event warnings point at a read-only tool; event alerts never age out

- **Where:** `src/farmbench/engine/events.ts` line ~108 (`EVENT_SYSTEM_TOOL_BY_AFFECTED_SYSTEM.livestock = 'get_herd_status'`), `#stagedEventNotices`; `src/farmbench/engine/predation.ts#predationAlerts` (`current.events.slice(-3)`).
- **What:** a `fox_raid`/`wildlife` EVENT_WARNING tells the agent to call `get_herd_status` (read-only). And `predationAlerts` reports the last three events forever, so an old kill keeps raising high severity.
- **Fix:** map livestock hazard events to actionable tools (`move_herd`, `manage_predation`, `manage_livestock action=microclimate predatorProofed:true`); window the event alerts to recent days using the stored `event.day`/`yearIndex`.

## F11 — Low — Kill is always exactly 1 head regardless of herd size

- **Where:** `src/farmbench/engine/predation.ts#advancePredationNight` line ~947 (`const head = kill ? 1 : 0;`).
- **What:** nightly risk is per-herd and a hit removes one animal whether the herd is 60 or 1,000 head; scaling the flock does not scale risk/reward.
- **Fix:** scale head lost with herd size (e.g. a published share with a 1-head floor) and document the unit in `lat.md/livestock-systems.md#Predation and barn hygiene`.

## F12 — Low — Hygiene → disease link is real but negligible and invisible

- **Where:** `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` (lines ~318–330); `src/farmbench/engine/livestock-tick.ts` lines ~1155–1165.
- **What:** `predationIntroductionMultiplier` (1.04 baseline, 1.25 dirty) multiplies a 0.02 annual baseline risk (≈1.1%/yr for 60 layers), and `Math.max(1, ...)` prevents clean hygiene from reducing risk. It is also not published to the agent.
- **Fix:** raise the disease base/anchor or apply hygiene to within-herd contact and prevalence; publish `introductionMultiplier` and the resulting annual risk in observation/`manage_predation action=status`.
- **Test:** a dirty-barn herd shows a materially higher infection rate than a clean one over a year.

## Notes

- Prior report contents were overwritten; this run re-derives findings from the current tree only.
- Only the report markdown files were modified; `src/`, tests, catalogs, config and `lat.md/` were untouched; no `prior/` or `probes/` directory existed in this report folder.

## Implementation status (2026-12-30)

All twelve findings were implemented and verified. Target test file:
`tests/unit/engine/seasonal-predation-readiness.test.ts` (13 assertions, 13 pass).

| ID | Severity | Status | Files / symbols | Targeted evidence |
|---|---|---|---|---|
| F1 | High | Implemented and verified | `src/farmbench/engine/predation.ts#predationHousingFactor`, `#predationRisk`; `src/farmbench/tools/registry/housing.ts#invokeMoveHerd`; `src/farmbench/engine/observe-alerts.ts` (`predation:risk:<herd>`); `src/farmbench/engine/livestock-tick-helpers.ts#applyFoxRaid` (reads `HOUSING_GUIDE_MATRIX`) | `seasonal-predation-readiness.test.ts`: confined risk ≤ 15% of range, proofed = 0; `move_herd` propagates `predatorProofed`; `lat.md/community-welfare.md` aligned |
| F2 | High | Implemented and verified | `src/farmbench/engine/predation.ts#PREDATOR_CONTROLS`, `#predatorControlCostCents`, `#barnHygieneCostCents`, `#installPredatorControl`, `#checkBarnHygiene` | `seasonal-predation-readiness.test.ts` F2: seed-1 isolated 365-day guarded NAV ≥ unguarded NAV (guarded +640c over unguarded at 60-head flock) |
| F3 | Medium | Implemented and verified | `src/farmbench/tools/registry/foundation.ts#herdStatus` (probability band via `predationRisk`/`predationRiskBand`; `historicalEvents` retained) | `seasonal-predation-readiness.test.ts` F3: `get_herd_status` band === `get_observation` band at day 177 (`high`) |
| F4 | Medium | Implemented and verified | `src/farmbench/engine/predation.ts#predationRisk` (phase-independent `'night'` coordinate), `#advancePredationNight(state, seed, nightClock?)`; `src/farmbench/engine/labor-system.ts#runNightDomainPasses` passes `clock` | `seasonal-predation-readiness.test.ts` F4: morning/evening/night risk identical; night event day equals completed night day |
| F5 | Medium | Implemented and verified | `src/farmbench/engine/observe-views.ts#projectHerdBlocks` (loss fields), `src/farmbench/tools/registry/foundation.ts`; `src/farmbench/engine/predation.ts#predationLossWindowCents`; `src/farmbench/engine/observe-alerts.ts` (`HERD_ATTRITION` → `manage_predation`) | `seasonal-predation-readiness.test.ts` F5: observation exposes loss fields and rolling 30-day window > 0 after a kill |
| F6 | Medium | Implemented and verified | `src/farmbench/engine/predation.ts#advancePredationNight` trims to newest `MAX_PREDATION_EVENTS` before every roll | `seasonal-predation-readiness.test.ts` F6: 500-night run remains capped at 24 and invariant-clean |
| F7 | Medium | Implemented and verified | `src/farmbench/engine/predation.ts#predationAlerts` (seasonal-band alert); `src/farmbench/tools/registry/predation.ts#predationToolEntries` (`enrolled:false`, register hints); `src/farmbench/tools/livestock/livestock.ts#livestockGuide`; `src/farmbench/engine/observe-views.ts#projectHerdBlocks` (`predationEnrolled`) | `seasonal-predation-readiness.test.ts` F7: unregistered status/risk list `enrolled:false`, `hygiene` NOT_FOUND carries register hint, guide exposes `predation`, peak-day alert present |
| F8 | Medium | Implemented and verified | `src/farmbench/runner/lifecycle-drivers-environmental.ts#seasonalPredationLens` (365-night guarded vs preyed transform on the real seam) | `seasonal-predation-readiness.test.ts` F8; `runLensCounterfactual('seasonal-predation-farmer','3',1)` returns `pass: true`, `deltaCents: 381` |
| F9 | Low | Implemented and verified | `src/farmbench/engine/predation.ts#predationRiskView` (`daysToPeak` wraps modulo 365) | `seasonal-predation-readiness.test.ts` F9: day 300 `daysToPeak` ≥ 0 and < 365 |
| F10 | Low | Implemented and verified | `src/farmbench/engine/predation.ts#predationAlerts` (`PREDATION_EVENT_ALERT_DAYS` window); `src/farmbench/engine/events.ts#eventEnablingTool` (fox_raid/wildlife/predator_pressure → `manage_predation action=install`) | `seasonal-predation-readiness.test.ts` F10: day-1 kill alert absent at day 60 |
| F11 | Low | Implemented and verified | `src/farmbench/engine/predation.ts#PREDATION_KILL_SHARE_PER_HEAD`, `#predationKillHead`, `#advancePredationNight`; `lat.md/livestock-systems.md` | `seasonal-predation-readiness.test.ts` F11: 60-head kill = 1, 500-head kill = 5 |
| F12 | Low | Implemented and verified | `src/farmbench/engine/predation.ts#predationIntroductionMultiplier`; `src/farmbench/engine/livestock-disease.ts#annualDiseaseRisk`, `#advanceHerdDisease` (no 1.0 clamp, hygiene also scales within-herd contact); observation/status expose multiplier and annual risk | `seasonal-predation-readiness.test.ts` F12: dirty multiplier > clean × 1.4 and annual hazard > clean × 1.4 |

### Intentional value changes (not regenerated)

- `PREDATOR_CONTROLS` costs are now per-head subscriptions (`electric_fence` 600+20/head, `night_penning` 300+10/head, `lighting` 200+8/head, `trap` 150+6/head) and `BARN_HYGIENE_COST_CENTS` is 30 + 0.25/head.
- `predationIntroductionMultiplier` baseline is 1.0 at bedding 90/pests 4 (clean ~0.85x, untended ~1.45x).
- `seasonal-predation-farmer` counterfactual hashes/deltas change because the lens now runs a 365-night predation year. `docs/reference/scripted-year-baseline.json` was **not** regenerated by operator instruction.
