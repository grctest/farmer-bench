# Core plan 12 - Information, advisors and session fidelity

> **Bundle:** digest C25 - 16 audits (advice sources, subscriptions, sensors, stance, memory, tool registry, observability fidelity, perturbation).
> **Evidence:** 85 findings - C0 H18 M32 L35. Source-verified; runtime never re-probed.
> **Read with:** `core_proposals/08-observation-and-facade.md`, plans 11 (observation), 07 (sensors/seams), 05 (consultations).
> **CORE_BACKLOG modules in scope:** info-sensors, observe, weather, agronomy, finance, flower-enterprise, automation, input-market, contractor-capacity.

## 1. Why this bundle

This is the "information economy" and its guarantees: what the agent can learn, what
it pays to learn, whether noise is actually hidden, and whether the fairness knobs
(stance, fidelity, perturbation) do what they claim. Four P0s here are guarantee
failures rather than mechanics: the run seed makes noise invertible, sensor
service state never reaches advice, wildlife hidden pressure leaks, and the
observability transforms are inverted.

## 2. Evidence base

| Slice | Audits | Severity | Richest |
|---|---|---|---|
| Information/advisors | 16 | H18 M32 L35 | observability-fidelity (9), stance-freeze (7), hidden-pressure-threshold (7), advisor-standing (6), perturbation-roundtrip (6), soil-lab-latency (6), agent-memory-archival-recall (6) |

## 3. Shared root causes

1. **Published run seed + stateless hash RNG** - every agent-facing noise draw is recomputable (also cited in information-staleness and owned-sensor notes).
2. **Advisory-only seams** - a computed record or verdict with no consumer.
3. **Readouts derived from a different source than enforcement.**
4. **Tool-name/argument resolution split across layers.**
5. **Bounded stores without retirement or overflow visibility.**
6. **Missing fixed-seed end-to-end evidence.**

## 4. Work packages

### WP-N01 Make agent-facing noise non-invertible from public config (P0)
- **Problem:** `uniform` is a stateless hash of `(seed, stream, day, phase, index)` and the run seed is published via `get_run_config`, so advice, consultation reliability, rumour truth, sensor noise and imagery draws can all be reproduced and inverted; raw request-time truth is persisted in canonical state (`groundedValue`).
- **Evidence:** `information/honest-advice-reader#AD-01`, `paid-consultation#PC-02`, `rumour-reliability#RR-02`, `owned-sensor-noise#SN-04`.
- **Files:** `core/rng.ts#uniform`, `engine/run-config.ts#publishWeatherSeed`, `tools/registry/foundation.ts#get_run_config`, `engine/info-network.ts#adviceObservation`, `#seededPriceRumourClaim`, `engine/consultation.ts#advanceConsultationNight`, `engine/sensor-irrigation.ts`, `engine/market-advice.ts#makePendingAdviceRequest`.
- **Change:** Derive agent-facing noise from a run-private salt persisted for replay (or stop publishing the seed / hash it with a server pepper); publish only non-invertible handles; never persist raw truth; add a reconstruction test that fails with public config alone.
- **Acceptance:** with the same public run config an agent implementing `uniform` cannot reproduce a source read's noise, while replay of persisted state stays bit-identical; weather consumers that legitimately need the seed keep working unchanged.

### WP-N02 Sensor service state must reach irrigation advice (P0)
- **Problem:** `moistureNoiseMultiplier` reads only the catalog multiplier and `active` flag; `sensor.drift`, `accuracy` and lifetime are written but never consumed, and the drift notice names a `recalibrate_sensor` tool that is not registered. `accuracy` is stored as `1 - noise` but consumed as noise.
- **Evidence:** `information/owned-sensor-noise#SN-01`..`#SN-05`.
- **Files:** `engine/sensor-irrigation.ts#moistureNoiseMultiplier`, `#advanceSensorDriftNight`, `#recalibrateSensor`, `tools/registry/info-records.ts#toSensorState`, `engine/scoring.ts`.
- **Change:** Register `recalibrate_sensor` resolving `sensorRecalibrationAction`; combine the catalog multiplier with `(1 + drift) x accuracyFactor` clamped to `[0.15, 1]`; add expiry fields and skip expired sensors; fix the `published ?? (1 - accuracy)` polarity.
- **Acceptance:** a drifted probe yields wider advice error and recalibration narrows it; at install + lifetime + 1 day the multiplier is 1 and advice equals no-sensor advice; unknown-id `accuracy: 1` yields multiplier 1.

### WP-N03 Stop leaking hidden wildlife pressure (P0)
- **Problem:** When no fresh sighting exists, `wildlifeFieldFactor` and `installWildlifeControl` fall back to the raw hidden pressure draw and publish pressure-linear numbers (`fieldDamageFactor`, net benefit) plus a payback gate.
- **Evidence:** `information/hidden-pressure-threshold#W1`, `#W2`.
- **Files:** `engine/wildlife.ts#wildlifeFieldFactor`, `#installWildlifeControl`, `tools/registry/wildlife.ts#get_wildlife_status`.
- **Change:** Never fall back to `wildlifePressure` in agent-facing reads; return `recommendations: null` with `staleObservation: true`; require a fresh observation for the payback gate and return only a coarse pass/fail.
- **Acceptance:** with a stale sighting, status/install expose no pressure-linear number and the gate refuses with `STALE_OBSERVATION`; with a fresh sighting the numbers are unchanged.
- **Coordination:** same engine seam as plan 03 WP-E03 - one owner.

### WP-N04 Perturbation round trip must be complete and proven (P0)
- **Problem:** Display-side transformations are not fully reversed (units hint never passed, rename applied only to some surfaces), the CLI probe never exercises renamed calls, and the profile-parity verifier has no producer - a silent 2.47x input error is possible.
- **Evidence:** `information/perturbation-roundtrip#P1`..`#P4`.
- **Files:** `runner/perturbation.ts#translateMetricAreas`, `#displayAreaFields`, `#canonicalToolName`, `#reverseKeys`, `providers/session.ts`, `cli/commands/run.ts`, `runner/dispatcher-scripted.ts`, `validity/gates.ts#verifyProfileParity`, `validity/production-verifiers.ts`.
- **Change:** Pass `unitsHint: true` (or reduce display keys), alias every model-visible tool mention, add a scripted baseline-vs-translated dispatcher probe comparing `stateHash` and inspection payloads, implement/emit profile-parity hashes, build the rename map from the registry (no `_v2` guessing) and drop the key-reversal no-op.
- **Acceptance:** property test `translate(display(v)) ~= v` over `AREA_KEYS`; twin-run probe shows equal `stateHash`; canonical tool names and existing snapshots unchanged.

### WP-N05 Fix the observability transforms (P0)
- **Problem:** `applyObservability` filters alerts by `expiresAtTick <= tick` (keeping expired, hiding live), recomputes only some derived counts after dropping records, and the delayed branch does not withhold the current-day transcript; two divergent fidelity policies serve the same level.
- **Evidence:** `information/observability-fidelity#F1`, `#F2`, `#F6`, `#F9`.
- **Files:** `runner/observability.ts#applyObservability`, `engine/observe.ts#AlertObservation`, `runner/dispatcher-transcript.ts#observationWithSessionContext`.
- **Change:** Filter delayed alerts by record age with `delayed`/`expired` labels; extract one shared policy core for both entry points; recompute every count/basis field after filtering; clear or filter the transcript.
- **Acceptance:** a live alert survives and an expired one is labelled; every id referenced by a count at `missing` exists; determinism tests keep passing.
- **Coordination:** merges with plan 11 WP-O06 (fidelity projection) - one owner for `runner/observability.ts`.

### WP-N06 Advisor standing: make the weight real or rename it (P1)
- **Problem:** `standingRating` derives from cash/debt/operating line only; `STANDING_WEIGHT` shapes a qualifier string and `appliedWeighting` but never the advice numbers or a decision; the override is test-only and one-directional.
- **Evidence:** `information/advisor-standing#A1`, `#A2`, `#A4`, `#A6`.
- **Files:** `engine/advisories.ts#standingRating`, `#STANDING_WEIGHT`, `#advisorAdvice`, `tools/registry/info-advice.ts`, `engine/observe.ts#get_standing`.
- **Change:** Either make the weight a real input to `AdviceObservation.errorBand`/`decisionUsable` and publish the applied effect, or remove it and rename the concept to farm credit standing; fix the description; drop the test-only override.
- **Acceptance:** a band change alters a concrete numeric advice field and a fixed-seed decision field; text/severity preservation tests keep passing.

### WP-N07 Stance as a run input, and separability as a gate (P1)
- **Problem:** `runPersona` has no stance parameter and drives a scripted dispatcher; `custom` stance has no guidance input; stance is absent from run config/manifest/provenance and `stancePromptLine` has no consumer. Separability is computed but never gates (the fairness gate passes when absent), and the shipped matrix is not separable.
- **Evidence:** `information/stance-freeze#S1`, `#S2`, `#S3`, `#S4`, `#S5`, `#S7`.
- **Files:** `runner/personas.ts#runPersona`, `runner/stance.ts#STANCE_DIRECTIVES`, `providers/session.ts#ProviderDayOptions`, `runner/run-provenance.ts`, `persistence/run-manifest.ts`, `runner/conduct.ts#buildStanceSeparabilityReport`, `#SEPARABILITY_THRESHOLD_PCT`, `validity/evidence.ts`, `validity/gates.ts#evaluateFairness`.
- **Change:** Add `stance`/`customStanceGuidance` to provider-day and play options, persist them in run config/manifest, feed the fairness bundle, add a dispatcher invariance test; derive `stanceSeparability` in the season validity assembly and fail V1 when a stance-labelled season omits it (after recalibration).
- **Acceptance:** the same call script under two stances yields identical envelopes/cash/NAV/stateHash and different prompt hashes; a non-separable report blocks release once enabled; a separable report passes.

### WP-N08 Bound and retire record stores; archive memory correctly (P1)
- **Problem:** Append-only stores enforce caps without pruning or eviction and the loss is invisible: imagery orders block `order_imagery` forever, consultations exhaust the market, archive front-drops break index cursors, and overflow is not surfaced. Memory overwrites the scratchpad without archiving, change detection is key-order sensitive, `memory_snapshot`/`tasks` tables are write-only, and paginators use offsets.
- **Evidence:** `information/information-staleness#ST-01`, `paid-consultation#PC-04`, `agent-memory-archival-recall#M1`..`#M6`.
- **Files:** `engine/imagery.ts#orderImagery`, `#MAX_IMAGERY_ORDERS`, `engine/consultation.ts#requestConsultation`, `engine/memory.ts#appendArchiveEntry`, `#paginateMemoryArchive`, `#applyMemoryPatch`, `#clearScratchpad`, `#paginateMemory`, `persistence/snapshot-storage.ts#persistTasksAndMemory`, `providers/prompt.ts`.
- **Change:** Prune/evict expired records before cap checks; add a monotonic `seq` cursor; publish archive length/overflow; archive the previous scratchpad before assignment; compare canonical hashes; verify-read or remove the redundant tables; use keyset cursors.
- **Acceptance:** the 13th imagery order succeeds after expiry; a seq-paged read across an overflow loses nothing; two same-day scratchpad writes leave both drafts and a reordered-key resend archives nothing; 12 fresh orders still refuse.

### WP-N09 One tool-name surface (P1)
- **Problem:** Aliases are exported as schemas but are not in `TOOL_REGISTRY`, placeholder/`agentSafe` filters are no-ops, three independent alias systems exist, and text discovery is capped at 200 names with no coverage assertion - so published tools cannot dispatch and V9 boundary evidence is inconsistent.
- **Evidence:** `information/registry-visibility#R1`, `#R3`, `#R4`, `rumour-reliability#RR-05`.
- **Files:** `tools/registry.ts#exportToolSchemas`, `#findTool`, `#toolViewFor`, `#availableToolsForState`, `providers/prompt.ts#visibleToolNames`, `runner/dispatcher.ts`, `runner/perturbation.ts#canonicalToolName`, `tools/registry/info-events.ts`.
- **Change:** Register aliases as first-class tools (or delete them), enforce placeholder/agentSafe in one admission authority, create one `resolveToolName`, assert information-domain tools survive the 200-name slice, align handler aliases with fallback schema keys.
- **Acceptance:** exported schema names equal provider-visible names and every one dispatches; unknown event ids still return `UNKNOWN_ID`; V9 still passes.

### WP-N10 Soil sampling conditions and nitrate-credit readout (P1/P2)
- **Problem:** WFPS is `waterMm/(1000*saturation)` but `waterMm` is capped at field capacity (max WFPS ~0.58), so the >0.9 waterlogging warning can never fire; `scout_field_visit` touches none of the condition inputs. `get_soil_report` publishes the potential credit while Night applies `min(credited, measured - soil nitrate)` and stores the full credited amount; no tool consumes the credit into a rate; the year lookup returns the first test, not the newest; the helper does not gate on availability.
- **Evidence:** `information/soil-lab-latency#L1`..`#L6`.
- **Files:** `engine/soil-test.ts#assessSoilTestSamplingConditions`, `#soilTestNitrateCredit`, `#filedSoilTestForYear`, `tools/registry/field-work-advisory.ts`, `tools/registry/field-work.ts#soil_test`, `tools/registry/info-economy.ts#scout_field_visit`, `engine/observe.ts`, `tools/registry/registry-work-orders.ts`, `#fertilise_field`.
- **Change:** Compute WFPS from pre-drain/ponded water or a realistic threshold; feed scout observations into conditions or remove the claim; store/expose `appliedKgHa` + `settledAt`; offer an explicit `useSoilTestCredit` mode; sort tests by sampledAt; gate the helper on availability.
- **Acceptance:** a saturated field produces the warning and doubled uncertainty; the report quotes the applied credit and a work order can use it; a dry field keeps its multipliers.

### WP-N11 Fidelity knobs must be live; no undocumented paid-read exemption (P1)
- **Problem:** Run-config noise/delay/missing/ambiguity values are persisted and invariant-checked but no transform reads them; no cross-level equivalence evidence exists; paid `get_advice` bypasses projection while `toolViewFor` reports it read-only.
- **Evidence:** `information/observability-fidelity#F3`..`#F5`, `#F8`.
- **Files:** `engine/run-config.ts#resolveRunConfig`, `engine/state/advanced-systems-state.ts`, `runner/observability.ts#applyAgentObservability`, `tools/registry/info-advice.ts`, `tools/registry.ts#toolViewFor`.
- **Change:** Thread `runConfig` into `ObservabilityOptions`; add a four-level scripted equivalence test on `stateHash`; project advice content through the agent transform; include the observation clock in the projection key; recompute or rename stale totals; use `isReadOnlyTool` in `toolViewFor`.
- **Acceptance:** two configs produce different transforms; one call script at four levels yields equal cash/NAV/stateHash; the paid-advice charge still debits.

### WP-N12 Wildlife control loop fidelity (P2)
- **Problem:** `scout_wildlife` reports activation from tool-local flags rather than recorded state; `spray_field` is not connected to vertebrate pressure; `wildlifeFieldFactor` applies a threshold cliff with a fixed crop value; `noiseMultiplier` is echoed as ignored; no fixed-seed loop evidence exists.
- **Evidence:** `information/hidden-pressure-threshold#W3`..`#W5`, `#W7`.
- **Files:** `engine/wildlife.ts#recordWildlifeObservation`, `#wildlifeFieldFactor`, `#wildlifeTreatmentDecision`, `#economicThresholdForSpecies`, `tools/registry/wildlife.ts`, `tools/registry/field-work.ts#spray_field`.
- **Change:** Derive flags from recorded state; route vertebrate treatment through `install_wildlife_control` only; smooth damage accrual and pass actual crop value/active controls; drop the ignored-arg echo; add a scripted scout-install-harvest twin test.
- **Acceptance:** an all-zero scout reports `seamActive: false` and is not charged; a control above threshold improves yield/cash vs an untreated twin on seed 1; pest spray profiles unchanged.
- **Coordination:** overlaps plan 03 WP-E01/E02.

### WP-N13 Forecast calibration uses one truth (P2)
- **Problem:** Forecasts are generated under the default weather regime but scored against the year's climate regime; submitted records are never resolved so `resolvedForecastOutcomes`/`outcomeToDate` are dead; same-day targets are accepted after weather is known; two `ForecastVariable` types collide.
- **Evidence:** `information/forecast-skill-auditor#FC-01`..`#FC-04`.
- **Files:** `engine/weather.ts#forecastWeatherWithConfidence`, `#ForecastVariable`, `engine/marketing-plan.ts#forecastCalibrationReport`, `#createForecastSubmission`, `engine/observe-alerts.ts#resolvedForecastOutcomes`, `tools/registry/info-records.ts#toForecastRecordState`.
- **Change:** Thread `state.climate`/catalog into both generation and scoring (or one resolver); add a Night resolver stamping realizedValue/error; require `targetAbsolute > currentAbsolute`; rename the weather-local type.
- **Acceptance:** under drought the forecast scores near its stated error and coverage stays near 80%; a resolved record appears after the target day; neutral-year scores unchanged.

### WP-N14 Paid scouting must beat the free walk (P2)
- **Problem:** `scout_field_visit` and free `scout_field` write the same gate-satisfying treatment verdict, so the paid visit buys only history.
- **Evidence:** `information/information-roi#IR-01`.
- **Files:** `tools/registry/info-economy.ts#scout_field_visit`, `tools/registry/field-work.ts#scout_field`, `tools/registry/field-work-resistance.ts`.
- **Change:** Make the free walk materially coarser/bounded or remove the paid tool and price the walk; document the intended difference.
- **Acceptance:** a paid visit yields a sharper verdict than the free walk on the same field/day; both still write a gate-satisfying record.

### WP-N15 Strip-trial results must be consumed (P2)
- **Problem:** `stripTrialVarietyDecision` is mirrored into `state.stripTrials` with no tool consumer; the same trials live in two unreconciled shapes; the value readout prices only existing trials.
- **Evidence:** `information/information-roi#IR-02`..`#IR-04`.
- **Files:** `engine/strip-trials.ts#stripTrialVarietyDecision`, `#settleStripTrialsNight`, `#stripTrialCostCents`, `tools/registry/info-economy.ts#run_strip_trial`, `tools/registry/info-value.ts`, `tools/registry/info-records.ts#toStripTrialState`.
- **Change:** Surface the winning variety in `get_trial_results` and let seed purchase accept a `trialId`; make one store authoritative; publish a design-cost table.
- **Acceptance:** a high-confidence settlement names the winner and a purchase consumes it; low-confidence trials still recommend nothing.

### WP-N16 Knowledge flags and rumour counters (P2)
- **Problem:** Knowledge flags only feed the advice fidelity multiplier while tool prose claims risk-rate effects; `info.rumours` is never incremented; `rumourTruthRate` is a deprecated alias the docs describe as a truth-rate control.
- **Evidence:** `information/rumour-reliability#RR-01`, `#RR-03`, `#RR-04`.
- **Files:** `engine/info-network.ts#knowledgeFlagReduction`, `#adjustedRiskRate`, `#rumourTruthRate`, `tools/registry/info-events.ts#attend_event`, `tools/registry/info-advice.ts#fidelityMultiplier`.
- **Change:** Consume flags in the gates their names claim (spray/compliance, storage rescue, hauling, resistance, credit) or reword the tool; increment or remove `rumours`; fix the docs.
- **Acceptance:** holding a flag changes a work-order eligibility or risk outcome; double attendance still returns `ALREADY_ATTENDED`.

### WP-N17 Consultation counters, ids and fee readout (P2)
- **Problem:** Status/alerts count lifetime requests while the cap is annual; ids use the mutable array length; the effective vet fee is not published.
- **Evidence:** `information/paid-consultation#PC-01`, `#PC-03`, `#PC-05`.
- **Files:** `engine/consultation.ts#requestConsultation`, `#consultationAlerts`, `#cancelConsultation`, `tools/registry/consultation.ts`.
- **Change:** Compute counters for the current year (publish lifetime separately), use a persisted monotonic id, quote the effective fee from the booking function.
- **Acceptance:** in year 2 a specialist with six year-1 requests reads 0/6 and a new request is accepted; the seventh same-year request is still refused.
- **Coordination:** merges with plan 05 WP-L03.

### WP-N18 Expiry and staleness readouts (P2)
- **Problem:** `get_advice` alerts exclude expired retained reads; imagery alert severity is inverted and `stale` counts expiring readings; subscription readouts label free sources as covered and quote an expiry one day late.
- **Evidence:** `information/information-staleness#ST-02`..`#ST-04`, `subscription-timeliness#SUB-02`.
- **Files:** `engine/info-state.ts#adviceAlerts`, `engine/imagery.ts#imageryAlerts`, `tools/registry/imagery.ts`, `tools/registry/info-advice.ts#infoAdviceToolEntries`, `engine/info-subscriptions.ts#createActiveSubscription`, `#advisedVisitCostCents`, `tools/registry/info-economy.ts`.
- **Change:** One expiry severity scale (expired above expiring), a separate `expiringSoon` count, expired-read alerts in `get_advice`, `coveredBySubscription` from actual coverage, return the stored expiry.
- **Acceptance:** a stale imagery reading outranks an expiring one and subscribe's date equals the persisted expiry; fresh reads produce no expiry alert.

### WP-N19 Advice handoff aliases and docs (P2)
- **Problem:** The published handoff says `adviceReadId` while `buy_machine` reads `recommendationId`, and `get_advice` accepts and ignores `recommendationId`; `AdviceRead.errorBand` is documented as an upper bound though the producer says it is not.
- **Evidence:** `information/honest-advice-reader#AD-02`, `#AD-03`.
- **Files:** `tools/registry/info-advice.ts`, `tools/registry/machinery.ts#buy_machine`, `tools/registry-types.ts`, `engine/info-state.ts#AdviceRead`, `engine/info-network.ts#adviceObservation`.
- **Change:** Accept `adviceReadId` aliases in `buy_machine` (or rename the published field), remove the ignored fallback key, reword the band comment.
- **Acceptance:** `buy_machine` with `adviceReadId` applies a fresh read; expired reads still return `STALE_ADVICE` and mismatched machines still `VALIDATION_ERROR`.

## 5. Suggested session split

| Sub-session | Work packages | Rationale |
|---|---|---|
| A - Hidden truth | WP-N01, WP-N03 | RNG salt + wildlife reads |
| B - Sensor & soil info | WP-N02, WP-N10 | Sensor lifecycle + soil lab |
| C - Fairness knobs | WP-N04, WP-N05, WP-N07, WP-N11 | Perturbation, fidelity, stance |
| D - Records & registry | WP-N08, WP-N09, WP-N17, WP-N18 | Caps, aliases, readouts |
| E - Advisory value | WP-N06, WP-N12, WP-N13, WP-N14, WP-N15, WP-N16, WP-N19 | Lower severity |

## 6. Coordination and deferral notes

- Heavy overlap with plans 03 (wildlife), 05 (consultations, observability), 07 (sensors) and 11 (observation/fidelity). Check `LEDGER.json`/`CORE_BACKLOG.json` for in-progress claims and `git status`; defer contended WPs (see `00-coordination-and-deferral-protocol.md`).
- `core_proposals/08` frames the observation/facade backlog; link it.
- Owner decisions: paid `get_advice` fidelity exemption; `missing` as a real level; alias tools dispatchable vs deleted; stance as real input vs rename the artifact; `custom` stance existence.

## 7. Definition of done

- Each P0/P1 WP lands with targeted positive/negative tests and a re-read of one representative audit.
- Only targeted checks; never the full suite or check chain.
- Record closed finding ids per audit path in the progress note.
