# Findings and fixes — wind-drift / downwind-exposure farmer

Severity-ranked findings from a source-verified audit of the continuous wind × direction × distance drift-exposure loop. Every section-4 symbol was opened in source and its callers traced across all 445 `.ts`/`.json` files under `src/` using a retrying search (the environment injects `EIO` on many files and on the bun binaries). No live model provider was invoked. Profit findings rest on the committed `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | `driftSetbackDistanceM` has no caller and its wind term is always 0 under generated wind; the live gate uses a fixed label buffer. | 2, 7 |
| F-02 | **High** | Continuous risk helpers `driftComplaintRisk`, `complaintLikely`, `sprayDriftExposureFactor` are dead duplicates; the live risk ignores wind in one case. | 3, 5, 6 |
| F-03 | **High** | No drift/wind/neighbour-geometry field in `FieldObservation`, `buildObservation`, `get_community` or the tool schemas; the edge is invisible and inexpressible. | 1, 3, 5 |
| F-04 | **High** | Spray drift gate is a binary, advisory-only warning that never blocks in `standard`; the entire ticket stop-rule hold/proceed tree is dead code. | 2, 4, 7 |
| F-05 | Medium-High | Wind is evaluated at creation vs completion day, magnitude is capped at 5 m/s, and two unit systems split the math. | 1, 3, 4, 5 |
| F-06 | Medium | Complaints have no causal feedback view: no community/drift alert, dead risk signal pushes the agent toward no repair action. | 6 |
| F-07 | **High** | Complaints mutate standing but standing only prices optional neighbour trades by ≤5% and has no NAV/score channel — drift is cosmetic in score. | 5, 6, 7 |
| F-08 | **Critical** | No fixed seed is profitable; drift play cannot move NAV; no drift-response driver exists. | 7 |
| F-09 | Medium | Efficacy drift uses a synthetic always-downwind proxy at 2× buffer; neighbour bearing is cardinal-only; the two deposition callers share no geometry. | 3, 5 |
| F-10 | Info (works) | Continuous `driftDepositionFactor` → efficacy debit and `applySprayDriftComplaints` → standing/notices are genuinely live and settle real state. | 3, 5, 6 |
| F-11 | Info (environment) | Safe runtime probes and seeded counterfactual could not run: injected `EIO` on bun binaries and `src/**`. No live model used. | all |

---

## F-01 — Critical — wind-scaled setback is dead and unreachable

- **Evidence:** `driftSetbackDistanceM` (`src/farmbench/engine/weather.ts:836-847`) returns `baseBufferM + max(0, windMs - 5) * 6`. A full `src/` caller trace finds only this definition — no tool, gate or settlement caller. `dailyWeather` bounds `windMs = 2 + 3*uniform(...)` to `[2,5]` (`weather.ts:129`), so `max(0, windMs - 5)` is always 0 and the function is a constant even if wired. The live path uses the static `CROP_PROTECTION_LABELS[productId].bufferM` of 10–20 m (`application-constraints.ts:515-588`) via `bufferMet` (`:173-185`), and `applySprayLabelChecks` omits `distanceToSensitiveM` (`work-order-label-checks.ts:147-163`) so `bufferMet` short-circuits true (`:182`). [[lat.md/weather#Field weather]] [[lat.md/compliance-trade#Application label checks]]
- **Effect:** The persona's headline requirement — a setback that scales continuously with wind — is doubly absent: no caller and no calibration range. The one blocking `BUFFER` cut is unreachable in `standard`.
- **Fix:** Call `driftSetbackDistanceM` in `applySprayLabelChecks` (`work-order-label-checks.ts:105-166`) with `baseBufferM = label.bufferM` and `windMs` from the resolved weather; return the `effectiveSetbackM` in tool data. Widen `dailyWeather`'s wind draw (`weather.ts:129`) into a range that crosses the 5 m/s knee (or retune the helper's knee/slope), and add a fixed-seed assertion that some day exceeds `baseBufferM`. Populate `distanceToSensitiveM` from `nearestSensitiveNeighbour` (already imported at `work-order-label-checks.ts:12,128`) and compare against the wind-scaled setback. Make `applySprayDriftComplaints` use `effectData.bufferM ?? label.bufferM` (`crop-interventions.ts:234`).

## F-02 — High — continuous risk helpers are dead duplicates

- **Evidence:** `driftComplaintRisk` (`community.ts:215-231`) takes only `neighbours` and sums fixed increments by neighbour kind with coarse 1/2/3 km buckets — it receives no wind speed or direction and is not continuous in distance. `complaintLikely` (`application-constraints.ts:291-301`) is a binary `windTowardSensitive && windMph>=5 && distance < 2*bufferM` gate. `sprayDriftExposureFactor` (`:939-954`) is a second continuous curve whose docstring claims it feeds the complaint roll. All three have **zero production callers** in `src/` (they appear only as definitions, plus `public/engine.ts:382,463` and `api-manifest.json:360,455` re-exports for the latter two). The live complaint path instead uses `driftDepositionFactor` (`crop-interventions.ts:261-268`). [[lat.md/community-welfare#Community standing]]
- **Effect:** Three competing "risk" definitions, none live; the documented continuous risk signal does not exist at runtime, and the one that would be continuous ignores wind.
- **Fix:** Designate `driftDepositionFactor` as the single risk kernel. Reimplement `driftComplaintRisk` to take wind/direction/distance and call it from the Night event path (F-07); delete or fold `complaintLikely` and `sprayDriftExposureFactor`, or route them through the same kernel. Remove the now-false docstring at `application-constraints.ts:933-938`.

## F-03 — High — drift edge is invisible and inexpressible at the tool surface

- **Evidence:** `FieldObservation` (`observe.ts:173-190`) has no wind/setback/deposition/complaint/neighbour field; `buildObservation`'s field projection (`:672-707`) matches, and the file has zero `drift`/`complaint`/`neighbour`/`deposition` occurrences. `communityReport` (`community.ts:141-167`) omits `distanceKm`, `bearing`, `sensitiveCrop`. `input-schema-fallbacks.ts#ALL_TOOL_ARG_KEYS` lists `distanceKm` (`:158`) but no wind keys; `input-schema-fallbacks.json` lists `windMs`/`windDirectionDeg` only in the global `all` set, and `spray_field` has `boomHeightM`/`distanceToSensitiveM` but no wind argument. [[lat.md/tools#Observations]] [[lat.md/tool-domains#Schema fallbacks]]
- **Effect:** The agent cannot compute or pass a drift judgment. It can read generic regional wind from `get_weather_forecast` (`registry/observe.ts:412-493`) but cannot combine it with neighbour geometry, and the engine silently derives its own wind at settlement.
- **Fix:** Extend `FieldObservation`/`buildObservation` with `windMs`, `windDirectionDeg`, `driftSetbackM`, `driftDepositionFactor`, `driftComplaintRisk` and a neighbour array; extend `communityReport` with distance/bearing/sensitivity; add a `get_drift_risk` read tool that returns field-specific risk and the exact `spray_field` arguments; add fall-back schema keys for wind inputs if the agent is allowed to override the derived wind.

## F-04 — High — no real hold/proceed gate; ticket stop tree is dead

- **Evidence:** `driftOffTarget` (`application-constraints.ts:282-288`) is `windTowardSensitive === true && windMph >= DRIFT_MIN_WIND_MPH (5)`, evaluated with `directionDelta <= 45` (`work-order-label-checks.ts:139-149`). `applySprayLabelChecks` only records violations/warnings (`:177-187`); `BLOCKING_LABEL_REASONS` is `PHI/REI/PLANT_BACK/BUFFER` (`:226-227`), excluding drift and wind. The whole-field conditions omit `distanceToSensitiveM`, so `BUFFER` cannot fire either. `weatherForSprayStop` (`spray-ticket-terms.ts:226-238`), `sprayStopBreach` (`:241-258`), `priceSprayStopBreach` (`:266-316`), `sprayTicketDriftMultiplier` (`:148-164`) and `applySprayTicketDriftTerm` (`:167-194`) have no callers in `src/`. [[lat.md/tool-domains#Work-order tools]]
- **Effect:** A windy, downwind spray books and runs with a warning; the persona cannot hold it. The one mechanism that encodes a wind cutoff (`stopRule.windKphMax`) is inert metadata.
- **Fix:** Add a `DRIFT_HOLD` domain rejection with `enablingTool` to `applySprayLabelChecks`, driven by the F-02 kernel and F-01 setback, overridable via explicit `driftOverride`. Wire `priceSprayStopBreach` into `applySprayWorkOrderCore` (`crop-operations.ts:566-601`) and charge `SPRAY_STOP_COST_HOURS` as real labour. Populate `distanceToSensitiveM` so `BUFFER` can block in `standard`.

## F-05 — Medium-High — wind day, magnitude and units

- **Evidence:** Label check reads `dailyWeather(seed, state.clock.day)` (`work-order-label-checks.ts:105`); settlement reads `dailyWeather(seed, completedClock.day)` / `appliedAt.day` (`crop-operations.ts:571-577`, `crop-interventions.ts:228-233`). Neither uses `weatherForRunDay` (`weather.ts:956-971`). `fieldWeather` (`:385-393`) and `applyClimateRegime` (`:645-651`) never modify wind. Wind is 2–5 m/s (`:129`), so deposition's wind term only spans ~0.50–0.65 (`driftDepositionFactor:828-832`). The label engine converts to mph (`work-order-label-checks.ts:106`; `application-constraints.ts:629`) against a 5 mph gate (`:17`).
- **Effect:** Queued orders can be judged on different wind than they settle under; the continuous knobs have almost no dynamic range; two unit systems invite miscalibration.
- **Fix:** Resolve wind once per spray event via `weatherForRunDay` and thread it through label check, settlement and complaints. Widen the wind distribution, then publish both m/s and mph values in the observation so the agent sees the same numbers the engine uses.

## F-06 — Medium — no causal feedback view after a complaint

- **Evidence:** `buildObservation` has no community/complaint alert (zero matching strings in `observe.ts`); the only post-complaint artifact is a notice. The risk signal that would warn before spraying is dead (F-02). Repair tools exist (`trade_with_neighbour`, `donate`, `share_equipment` in `tools/registry/community.ts:125-453`) but are never recommended by an alert.
- **Effect:** An agent that causes drift is not steered toward calmer wind windows or standing repair; the loop has no learning signal.
- **Fix:** Add a `community`/`drift` observation view with standing, complaint counts, last cause and a `drift` alert naming both the safer wind window and `donate`/`trade_with_neighbour` as repair actions.

## F-07 — High — standing consequence is cosmetic in score

- **Evidence:** `communityStandingMultiplier` = `0.95 + standing/1000` (`community.ts:72-74`) is used only by `neighbourPriceCents` in the optional `trade_with_neighbour` tool (`tools/registry/community.ts:30-35,156`). The module header states standing is "not an asset: no NAV value, no yield effect" (`community.ts:1-7`), repeated at `registry/community.ts:114`. `negotiate_lease` uses reputation, not standing (`:543-546`). `recordNeighbourComplaint` docks −12 (`:199`) but nothing scores it. [[lat.md/community-welfare#Community standing]]
- **Effect:** Complaints genuinely mutate state (F-10) but do not punish the run; wind-smart timing cannot be rewarded.
- **Fix:** Give standing a priced, scored channel (wider multiplier applied to a recurring local revenue/cost, or an explicit conduct bucket in `scoreFarmRun`), and feed computed drift risk into `applyCommunityComplaintEvents` (`community.ts:289`, called at `finance/lifecycle-night.ts:21`) so windy exposure can raise an event rather than relying only on scripted ids.

## F-08 — Critical — no profitable seed; drift cannot move the score

- **Evidence:** `docs/reference/scripted-year-baseline.json:14-45`: profitCents −5,634,594 / −5,100,325 / −4,928,778, `profitable:false` for seeds 1/2/3, one harvested lot. `README.md:3-7` and [[lat.md/agent-readiness#Final remediation pass (current implemented state)]] confirm fixed-cost/yield calibration is an open external-data gap. With F-01/F-04/F-07 inert or cosmetic, even perfect drift play cannot recover ~$50k.
- **Fix:** After F-01–F-05 and F-07 land, add a `drift_response` driver publishing a score band and a counterfactual asserting calm-timed spray NAV > windy spray NAV; rebalance fixed costs/yields and enforce a profitability floor in `scripts/check-reference-year.ts` and the V-gates. [[lat.md/validity-evidence#Baselines]]

## F-09 — Medium — synthetic deposition proxy and cardinal neighbour bearing

- **Evidence:** `applySprayWorkOrderCore` places the deposition target at `distM = max(100, labelBufferM*2)` along the wind direction (`crop-operations.ts:580-585`), so alignment is ~0 by construction and no neighbour enters the efficacy path. The complaint path uses real neighbour geometry (`crop-interventions.ts:255-268`), so the two `driftDepositionFactor` callers share no target. `BEARING_DEG` supports only north/east/south/west (`crop-interventions.ts:203-208`). [[lat.md/weather#Field weather]]
- **Fix:** Build one neighbour target list per spray event and pass it to both callers; replace cardinal bearing with degrees or neighbour coordinates. Add a test that a neighbour at 295° differs from one at 270°.

## F-10 — Info (verified working, no fix required)

- `driftDepositionFactor` (`weather.ts:803-833`) is continuous in wind, direction and distance and is called from `crop-operations.ts:586` (on-target efficacy via `sprayCoverageEfficacy`, `crop-interventions.ts:187-200`) and `crop-interventions.ts:261` (neighbour exposure).
- `applySprayDriftComplaints` (`crop-interventions.ts:215-292`) performs real state mutation: `recordNeighbourComplaint` (−12 standing, +1 complaint, timestamps; `community.ts:196-209`) plus a deduplicated `SPRAY_DRIFT_COMPLAINT` notice and a `sprayGuardCoverFactor` mitigation.
- `applyCommunityComplaintEvents` (`community.ts:289-335`) runs Nightly via `finance/lifecycle-night.ts:21` and mutates standing once per active complaint event.
- Spray work orders bind machine/operator or queue, consume inventory and post a balanced ledger entry (`crop-operations.ts:465-520`); 1460-tick clock (`clock.ts:20`, `calendar.ts:8`); canonical tick order (`tick.ts#CANONICAL_SYSTEM_ORDER`); dual-basis scoring (`scoring.ts#scoreFarmRun`). [[lat.md/simulation#Phase clock]] [[lat.md/scheduler#Work orders]]

## F-11 — Info (environment, no code fix)

- `bun run farmbench --help`, `farmbench catalog check` and a seeded counterfactual could not run: every available binary (`node_modules/.bin/bun`, `/workspace/.tools/bun`, `/home/opencode/bun`) returned `EIO reading ...`, `CouldntReadCurrentDirectory` or `Script not found`. A handful of `src/**` files are intermittently unreadable even to retrying Python reads. No live model provider was invoked. Re-run the probes when the EIO injection is cleared and append observed results to this folder.

## Recommended fix order

1. **F-01, F-04** — make setback wind-scaled and reachable, and give the agent a real hold/proceed rejection; without these there is no lever to express the strategy.
2. **F-02, F-05** — consolidate on one continuous risk kernel, resolve wind once per event, and widen the wind range so the continuous math has dynamic range.
3. **F-03, F-06** — expose wind, setback, deposition, neighbour geometry and complaint feedback through observation, `get_community` and a `get_drift_risk` tool so the agent can perceive and act.
4. **F-07, F-08** — give standing a scored economic channel, rebalance economics, enforce a profitability floor, and publish a drift-response driver/counterfactual.
5. **F-09, F-11** — unify deposition geometry and neighbour bearing resolution; re-run fixed-seed probes once the environment is readable.
