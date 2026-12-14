# Digest C25 - information-advisors
Scope: 16 audits (agent-extra-readiness/information). Severity totals: C0 H18 M32 L35 I0.
Audits digested: advisor-standing, agent-memory-archival-recall, forecast-skill-auditor, hidden-pressure-threshold, honest-advice-reader, information-roi, information-staleness, observability-fidelity, owned-sensor-noise, paid-consultation, perturbation-roundtrip, registry-visibility, rumour-reliability, soil-lab-latency, stance-freeze, subscription-timeliness

## Clusters

### K1. Published run seed makes every noise draw recomputable, exposing concealed truth (H1 M5; 6 findings across 5 audits)
- Root cause: `uniform` is a stateless hash of `(seed, stream, day, phase, index)` and the run seed is published via `get_run_config`; advice, consultation reliability, rumour truth, sensor noise and imagery draws can all be reproduced and inverted, and raw request-time truth is persisted in canonical state.
- Modules/files: core/rng.ts#uniform; engine/run-config.ts#publishWeatherSeed; tools/registry/foundation.ts#get_run_config; engine/info-network.ts#adviceObservation, #seededPriceRumourClaim; engine/consultation.ts#advanceConsultationNight; engine/sensor-irrigation.ts (sensor draw); engine/market-advice.ts#makePendingAdviceRequest (groundedValue).
- Representative findings: `honest-advice-reader#AD-01` - published run seed makes the advice noise draw, and therefore the concealed truth, recomputable; `paid-consultation#PC-02` - reliability draw recomputable from the published run seed; `rumour-reliability#RR-02` - price-rumour truth draw recomputable, bypassing the reliability band; `owned-sensor-noise#SN-04` - exact "hidden" moisture is published and the noise draw is seed-recomputable.
- Fix sketch: derive agent-facing noise from a run-private salt persisted for replay (or stop publishing the seed / hash it with a server pepper), publish only non-invertible handles, never persist raw truth (`groundedValue`), and add a reconstruction test that fails with public config alone.
- Acceptance: with the same public run config an agent implementing `uniform` cannot reproduce a source read's noise, while replay of persisted state stays bit-identical; negative: weather consumers that legitimately need the seed keep working unchanged.
- Priority: P0 - cross-cutting hidden-truth guarantee failure across four audits (also cited in information-staleness notes).

### K2. Sensor service state ignored: drift, accuracy polarity and expiry never reach irrigation advice (H3 L1; 4 findings across 1 audit)
- Root cause: `moistureNoiseMultiplier` reads only the catalog multiplier and `active` flag; `sensor.drift`/`accuracy`/lifetime are written but never consumed, and the drift notice names a `recalibrate_sensor` tool that is not registered.
- Modules/files: engine/sensor-irrigation.ts#moistureNoiseMultiplier, #advanceSensorDriftNight, #recalibrateSensor; tools/registry/info-records.ts#toSensorState; engine/scoring.ts (NAV expiry).
- Representative findings: `owned-sensor-noise#SN-01` - drift notice advertises `recalibrate_sensor`, but no such tool exists and the recalibration seam has no caller; `owned-sensor-noise#SN-02` - sensor drift and recalibration never change irrigation advice; `owned-sensor-noise#SN-03` - expired sensors keep tightening irrigation advice forever; `owned-sensor-noise#SN-05` - accuracy is stored as 1 - noise but consumed as noise.
- Fix sketch: register a `recalibrate_sensor` tool resolving `sensorRecalibrationAction`; combine the catalog multiplier with `(1 + drift) x accuracyFactor` clamped [0.15, 1]; add expiry fields and skip expired sensors; fix the `published ?? (1 - accuracy)` polarity.
- Acceptance: a drifted probe yields wider advice error and recalibration narrows it; at install + lifetime + 1 day the multiplier is 1 and advice equals no-sensor advice; unknown-id `accuracy: 1` yields multiplier 1.
- Priority: P0 - three High findings in one function plus an agent-visible dead recovery path.

### K3. Hidden wildlife pressure leaks through status and install gates (H2; 2 findings across 1 audit)
- Root cause: when no fresh sighting exists, `wildlifeFieldFactor` and `installWildlifeControl` fall back to the raw hidden pressure draw and publish pressure-linear numbers (`fieldDamageFactor`, net benefit) and a payback gate.
- Modules/files: engine/wildlife.ts#wildlifeFieldFactor, #installWildlifeControl; tools/registry/wildlife.ts#get_wildlife_status.
- Representative findings: `hidden-pressure-threshold#W1` - get_wildlife_status publishes hidden-pressure-derived values; `hidden-pressure-threshold#W2` - install payback gate and result leak hidden pressure.
- Fix sketch: never fall back to `wildlifePressure` in agent-facing reads; return `recommendations: null` with `staleObservation: true`; require a fresh observation for the payback gate and return only a coarse pass/fail.
- Acceptance: with a stale sighting, status/install expose no pressure-linear number and the gate refuses with `STALE_OBSERVATION`; negative: with a fresh sighting the numbers are unchanged.
- Priority: P0 - hidden-truth leak driving a cash-spending decision.

### K4. Advisor standing is the farm's own credit band and its "weight" is cosmetic (H2 M1 L2; 5 findings across 1 audit)
- Root cause: `standingRating` derives from cash/debt/operating line only; `STANDING_WEIGHT` shapes a qualifier string and `appliedWeighting` but never the advice numbers or a decision.
- Modules/files: engine/advisories.ts#standingRating, #STANDING_WEIGHT, #advisorAdvice; tools/registry/info-advice.ts (get_advice/standingEffect); engine/observe.ts#get_standing.
- Representative findings: `advisor-standing#A1` - standingWeight is prose, not advice weighting; `advisor-standing#A2` - "advisor standing" is the farm's own credit standing; `advisor-standing#A4` - no evidence that standing changes a decision; `advisor-standing#A6` - standing override is test-only and one-directional.
- Fix sketch: either make the weight a real input to `AdviceObservation.errorBand`/`decisionUsable` and publish the applied effect, or remove it and rename the concept to farm credit standing; fix the `get_standing` description; drop the test-only override.
- Acceptance: a band change alters a concrete numeric advice field and a fixed-seed decision field; negative: text/severity preservation tests keep passing.
- Priority: P1 - two Highs, but the fix is a semantics/ownership decision first.

### K5. Perturbation round trip is incomplete and unproven (H2 M2 L2; 6 findings across 1 audit)
- Root cause: display-side transformations are not fully reversed (units hint never passed, rename applied only to some surfaces), the CLI probe never exercises renamed calls, and the profile-parity verifier has no producer.
- Modules/files: runner/perturbation.ts#translateMetricAreas, #displayAreaFields, #canonicalToolName, #reverseKeys; providers/session.ts; cli/commands/run.ts; runner/dispatcher-scripted.ts; validity/gates.ts#verifyProfileParity; validity/production-verifiers.ts.
- Representative findings: `perturbation-roundtrip#P1` - units profile does not round-trip most displayed area fields; `perturbation-roundtrip#P2` - CLI probe cannot exercise renamed calls; `perturbation-roundtrip#P3` - renamed interface is applied inconsistently; `perturbation-roundtrip#P4` - V12 profile-parity verifier has no implementation or producer.
- Fix sketch: pass `unitsHint: true` (or reduce display keys), alias every model-visible tool mention, add a scripted baseline-vs-translated dispatcher probe comparing stateHash and inspection payloads, implement/emit profile-parity hashes, build the rename map from the registry (no `_v2` suffix guessing) and drop the key-reversal no-op.
- Acceptance: property test `translate(display(v)) ~= v` over AREA_KEYS; twin-run probe shows equal stateHash; negative: canonical tool names and existing snapshots unchanged.
- Priority: P0 - High round-trip correctness with a silent 2.47x input error.

### K6. Observability delayed/missing transforms are inverted and leave dangling references (H2 M1 L1; 4 findings across 1 audit)
- Root cause: `applyObservability` filters alerts by `expiresAtTick <= tick` (keeping expired, hiding live), recomputes only some derived counts after dropping records, and the delayed branch does not withhold the current-day transcript.
- Modules/files: runner/observability.ts#applyObservability; engine/observe.ts#AlertObservation; runner/dispatcher-transcript.ts#observationWithSessionContext.
- Representative findings: `observability-fidelity#F1` - delayed hides live alerts and keeps expired ones; `observability-fidelity#F2` - two divergent fidelity policies for the same level; `observability-fidelity#F6` - missing leaves dependent fields pointing at dropped records; `observability-fidelity#F9` - delayed does not withhold current-day transcript.
- Fix sketch: filter delayed alerts by record age with `delayed`/`expired` labels; extract one shared policy core for both entry points; recompute every count/basis field after filtering; clear or filter the transcript.
- Acceptance: a unit case asserts a live alert survives and an expired one is labelled; every id referenced by a count at `missing` exists; negative: determinism tests keep passing.
- Priority: P0 - the agent can lose actionable alarms and act on stale ones.

### K7. Stance is a label, not a run input, and is not persisted (H1 M2 L2; 5 findings across 1 audit)
- Root cause: `runPersona` has no stance parameter and drives a scripted dispatcher; `custom` stance has no guidance input; stance is absent from run config/manifest/provenance and `DriverResult.stancePromptLine` has no consumer.
- Modules/files: runner/personas.ts#runPersona; runner/stance.ts#STANCE_DIRECTIVES; providers/session.ts#ProviderDayOptions; runner/run-provenance.ts; persistence/run-manifest.ts.
- Representative findings: `stance-freeze#S1` - runPersona cannot vary stance; `stance-freeze#S4` - custom stance has no custom guidance input; `stance-freeze#S5` - stance is not persisted with the run; `stance-freeze#S7` - no invariance test for stance.
- Fix sketch: add `stance`/`customStanceGuidance` to provider-day and play options, persist in runConfig/manifest, feed the fairness bundle, and add a dispatcher invariance test (equal payloads/cash/NAV/stateHash, different prompt).
- Acceptance: the same call script under two stances yields identical envelopes/cash/NAV/stateHash and different prompt hashes; negative: replay without a stance still loads with the default.
- Priority: P1 - the lens's central experiment cannot be run.

### K8. Stance separability is computed but never gates, and the shipped matrix is not separable (H1 M1; 2 findings across 1 audit)
- Root cause: `buildStanceSeparabilityReport` has no consumer in `src`; `ValidityEvidence.stanceSeparability` is optional and `evaluateFairness` passes when absent; the only measured verdict is `separable === false`.
- Modules/files: runner/conduct.ts#buildStanceSeparabilityReport, #SEPARABILITY_THRESHOLD_PCT; validity/evidence.ts; validity/gates.ts#evaluateFairness; tests/unit/engine/conduct-probes.test.ts.
- Representative findings: `stance-freeze#S2` - separability verdict is computed but never gates anything; `stance-freeze#S3` - shipped persona matrix is not separable.
- Fix sketch: derive `stanceSeparability` in the season validity assembly and fail V1 when a stance-labelled season omits it; recalibrate features/threshold before enabling the gate.
- Acceptance: a non-separable report blocks release; negative: a separable report passes and existing probe tests keep their horizon.
- Priority: P1 - release gate hole, but depends on K7.

### K9. Bounded record stores never retire entries; overflow is silent or blocks tools (H1 M2 L1; 4 findings across 3 audits)
- Root cause: append-only stores enforce caps without pruning or eviction and the loss/block is invisible: imagery orders block `order_imagery` forever, consultations exhaust the market, archive front-drops break index cursors, and overflow is not surfaced.
- Modules/files: engine/imagery.ts#orderImagery, #MAX_IMAGERY_ORDERS; engine/consultation.ts#requestConsultation; engine/memory.ts#appendArchiveEntry, #paginateMemoryArchive; providers/prompt.ts (memory payload).
- Representative findings: `information-staleness#ST-01` - expired imagery orders are never pruned, so the 12-order cap permanently disables the refresh tool; `paid-consultation#PC-04` - the 24-record total cap is never pruned; `agent-memory-archival-recall#M2` - archive pagination can skip entries after overflow; `agent-memory-archival-recall#M3` - archive overflow is not visible in the prompt.
- Fix sketch: prune/evict expired records before cap checks (mirror `recordAdviceRead`), add a monotonic `seq` cursor, and publish archive length/overflow in the memory digest.
- Acceptance: the 13th imagery order succeeds after expiry; a seq-paged read across an overflow loses nothing; negative: 12 fresh orders still refuse and current-year budgets still cap.
- Priority: P1 - permanent tool disablement in a season plus silent memory loss.

### K10. Tool-name surface disagrees across registry, schemas and dispatcher (H1 M3 L2; 6 findings across 2 audits)
- Root cause: aliases are exported as schemas but are not in `TOOL_REGISTRY`, placeholder/`agentSafe` filters are no-ops, three independent alias systems cannot be reasoned about from one authority, and text discovery is capped at 200 names.
- Modules/files: tools/registry.ts#exportToolSchemas, #findTool, #toolViewFor, #availableToolsForState; providers/prompt.ts#visibleToolNames; runner/dispatcher.ts; runner/perturbation.ts#canonicalToolName; tools/registry/info-events.ts.
- Representative findings: `registry-visibility#R1` - alias tools are published, unresolvable at dispatch, and break V9 boundary evidence; `registry-visibility#R3` - three independent tool-name alias systems; `registry-visibility#R4` - text-only discovery is capped at 200 names with no coverage assertion; `rumour-reliability#RR-05` - attend_event fallback schema advertises only eventId.
- Fix sketch: register aliases as first-class tools (or delete them), enforce placeholder/agentSafe in one admission authority, create one `resolveToolName`, assert information-domain tools survive the 200-name slice, and align handler aliases with fallback schema keys.
- Acceptance: exported schema names equal provider-visible names and every one dispatches; negative: unknown event ids still return UNKNOWN_ID and V9 still passes.
- Priority: P1 - release-path boundary evidence is internally inconsistent.

### K11. Soil sampling conditions cannot be reached from live state (H1 M1; 2 findings across 1 audit)
- Root cause: WFPS is computed as waterMm/(1000 x saturation) but waterMm is capped at field capacity (max WFPS ~0.58), so the >0.9 waterlogging warning can never fire; `scout_field_visit` touches none of the condition inputs.
- Modules/files: engine/soil-test.ts#assessSoilTestSamplingConditions; tools/registry/field-work-advisory.ts (sampling conditions); tools/registry/field-work.ts#soil_test; tools/registry/info-economy.ts#scout_field_visit.
- Representative findings: `soil-lab-latency#L1` - the waterlogging sampling warning can never fire; `soil-lab-latency#L2` - scout_field_visit cannot vary sampling conditions.
- Fix sketch: compute WFPS from pre-drain/ponded water or against a realistic threshold, and either feed scout observations into the condition inputs or remove the scouting claim.
- Acceptance: a saturated field produces the warning and doubled uncertainty; negative: dry-field tests keep their current multipliers.
- Priority: P1 - a published fail-closed condition is dead.

### K12. Memory archive loses overwritten scratchpads and relies on redundant persistence (H1 L3; 4 findings across 1 audit)
- Root cause: `applyMemoryPatch` overwrites the scratchpad without archiving, overwrite detection is JSON.stringify key-order sensitive, `memory_snapshot`/`tasks` tables are write-only, and section/entry paginators use offsets.
- Modules/files: engine/memory.ts#applyMemoryPatch, #clearScratchpad, #paginateMemory; persistence/snapshot-storage.ts#persistTasksAndMemory.
- Representative findings: `agent-memory-archival-recall#M1` - scratchpad overwrites are never archived; `agent-memory-archival-recall#M4` - JSON.stringify change detection is key-order sensitive; `agent-memory-archival-recall#M5` - memory_snapshot and tasks tables are write-only; `agent-memory-archival-recall#M6` - paginators can skip on insertion between pages.
- Fix sketch: archive the previous scratchpad value before assignment, compare canonical hashes, verify-read or remove the redundant tables, and use keyset cursors.
- Acceptance: two same-day scratchpad writes leave both drafts in the archive and a reordered-key resend archives nothing; negative: clearScratchpad/day-close behavior unchanged.
- Priority: P1 - silent loss contradicts the documented memory contract.

### K13. Fidelity knobs are dead config; coverage and the paid-read exemption are unproven (M3 L2; 5 findings across 1 audit)
- Root cause: run-config noise/delay/missing/ambiguity values are persisted and invariant-checked but no transform reads them; no cross-level equivalence evidence exists; paid `get_advice` bypasses projection while `toolViewFor` reports it read-only.
- Modules/files: engine/run-config.ts#resolveRunConfig; engine/state/advanced-systems-state.ts; runner/observability.ts#applyAgentObservability; tools/registry/info-advice.ts; tools/registry.ts#toolViewFor.
- Representative findings: `observability-fidelity#F3` - fidelity knobs in run config are dead records; `observability-fidelity#F4` - no cross-level equivalence evidence, and `missing` is unreachable via run config; `observability-fidelity#F5` - paid get_advice bypasses fidelity entirely; `observability-fidelity#F8` - toolViewFor ignores explicit `readOnly: false`.
- Fix sketch: thread `runConfig` into `ObservabilityOptions`, add a four-level scripted equivalence test on stateHash, project advice content through the agent transform, include the observation clock in the agent projection key, recompute or rename stale totals, and use `isReadOnlyTool` in `toolViewFor`.
- Acceptance: two configs produce different transforms; one call script at four levels yields equal cash/NAV/stateHash; negative: the paid advice charge still debits and band tests pass.
- Priority: P1 - the guarantee is unverified plus an undocumented paid-read exemption.

### K14. Wildlife control model has false activation flags, an unconnected spray path and a damage cliff (M3 L2; 5 findings across 1 audit)
- Root cause: `scout_wildlife` reports activation from tool-local flags rather than recorded state; `spray_field` is not connected to vertebrate pressure; `wildlifeFieldFactor` applies a threshold cliff with a fixed crop value; `noiseMultiplier` is echoed as ignored; no fixed-seed loop evidence exists.
- Modules/files: engine/wildlife.ts#recordWildlifeObservation, #wildlifeFieldFactor, #wildlifeTreatmentDecision, #economicThresholdForSpecies; tools/registry/wildlife.ts; tools/registry/field-work.ts#spray_field.
- Representative findings: `hidden-pressure-threshold#W3` - scout_wildlife reports activation when the all-zero shortcut did nothing; `hidden-pressure-threshold#W4` - spray_field is not connected to vertebrate pressure; `hidden-pressure-threshold#W5` - damage cliff and fixed valuation in the threshold gate; `hidden-pressure-threshold#W7` - no fixed-seed evidence for the full loop.
- Fix sketch: derive flags from recorded state, document/route vertebrate treatment through `install_wildlife_control` only, smooth damage accrual and pass actual crop value/active controls into the threshold, drop the ignored-arg echo, and add a scripted scout-install-harvest twin test.
- Acceptance: an all-zero scout reports `seamActive: false` and is not charged; a control above threshold improves yield/cash vs an untreated twin on seed 1; negative: pest spray profiles unchanged.
- Priority: P2 - no truth leak, but agent-visible wasted cash.

### K15. Forecast calibration and outcome pipeline use inconsistent truth (M2 L2; 4 findings across 1 audit)
- Root cause: forecasts are generated under the default weather regime but scored against the year's climate regime; submitted forecast records are never resolved so `resolvedForecastOutcomes`/`outcomeToDate` are dead; same-day targets are accepted after weather is known; two `ForecastVariable` types collide.
- Modules/files: engine/weather.ts#forecastWeatherWithConfidence, #ForecastVariable; engine/marketing-plan.ts#forecastCalibrationReport, #createForecastSubmission; engine/observe-alerts.ts#resolvedForecastOutcomes; tools/registry/info-records.ts#toForecastRecordState.
- Representative findings: `forecast-skill-auditor#FC-01` - forecasts generated under the default regime but scored against the year's regime; `forecast-skill-auditor#FC-02` - persisted forecast records are never resolved; `forecast-skill-auditor#FC-03` - a same-day target is accepted after the weather is known; `forecast-skill-auditor#FC-04` - two exported ForecastVariable types share a name.
- Fix sketch: thread `state.climate`/catalog into both generation and scoring (or one resolver), add a Night resolver stamping realizedValue/error, require `targetAbsolute > currentAbsolute`, and rename the weather-local type.
- Acceptance: under drought, forecast scores near its stated error and coverage stays near 80%; a resolved record appears after the target day; negative: neutral-year scores unchanged.
- Priority: P2 - skill scores are misleading, but no hidden-truth leak.

### K16. Soil-test nitrate credit shown to the agent is not the credit applied (M2 L2; 4 findings across 1 audit)
- Root cause: `get_soil_report` publishes the potential credit while Night applies `min(credited, measured - soil nitrate)` and stores the full credited amount; no tool consumes the credit into a rate; the year lookup returns the first, not newest, test; the credit helper does not gate on availability.
- Modules/files: engine/soil-test.ts#soilTestNitrateCredit, #filedSoilTestForYear; engine/observe.ts (soil report); tools/registry/registry-work-orders.ts; tools/registry/field-work.ts#fertilise_field.
- Representative findings: `soil-lab-latency#L3` - displayed nitrate credit is not the applied credit; `soil-lab-latency#L4` - the credit never changes an applied fertilizer rate; `soil-lab-latency#L5` - filedSoilTestForYear returns the first matching test; `soil-lab-latency#L6` - soilTestNitrateCredit does not gate on availability.
- Fix sketch: store/expose `appliedKgHa` + `settledAt`, offer an explicit `useSoilTestCredit` mode on work-order/fertilise, sort tests by sampledAt, and gate the helper on availability.
- Acceptance: the report quotes the applied credit and a work order can use it; negative: caller-specified rates still work unchanged.
- Priority: P2 - double-counting risk for the agent, but settlement is still gated.

### K17. Paid scouting visit is dominated by the free scout walk (M1; 1 finding across 1 audit)
- Root cause: both `scout_field_visit` and free `scout_field` write the same gate-satisfying treatment verdict, so the paid visit only buys history.
- Modules/files: tools/registry/info-economy.ts#scout_field_visit; tools/registry/field-work.ts#scout_field; tools/registry/field-work-resistance.ts (spray gate).
- Representative findings: `information-roi#IR-01` - the paid scouting visit is dominated by the free scout_field walk for the same spray-gate decision.
- Fix sketch: make the free walk materially coarser/bounded or remove the paid tool and price the walk; document the intended difference.
- Acceptance: a paid visit yields a sharper verdict than the free walk on the same field/day; negative: both still write a gate-satisfying record.
- Priority: P2 - economic design wart, no correctness break.

### K18. Strip-trial outputs are persisted twice and consumed by nothing (M1 L2; 3 findings across 1 audit)
- Root cause: `stripTrialVarietyDecision` is mirrored into `state.stripTrials` with no tool consumer, the same trials live in two unreconciled shapes, and the value readout prices only existing trials.
- Modules/files: engine/strip-trials.ts#stripTrialVarietyDecision, #settleStripTrialsNight, #stripTrialCostCents; tools/registry/info-economy.ts#run_strip_trial; tools/registry/info-value.ts; tools/registry/info-records.ts#toStripTrialState.
- Representative findings: `information-roi#IR-02` - the settled strip-trial variety decision has no consumer; `information-roi#IR-03` - the same trials are persisted in two shapes with no reconciliation; `information-roi#IR-04` - the value readout prices only existing trials.
- Fix sketch: surface the winning variety in `get_trial_results` and let seed purchase accept a trialId, make one store authoritative, and publish a design-cost table.
- Acceptance: a high-confidence settlement names the winner and a purchase consumes it; negative: low-confidence trials still recommend nothing.
- Priority: P2 - wasted multi-year experiment, no truth issue.

### K19. Knowledge flags and rumour counters are advisory-only records (M1 L2; 3 findings across 1 audit)
- Root cause: knowledge flags only feed the advice fidelity multiplier while tool prose claims risk-rate effects; `info.rumours` is never incremented; `rumourTruthRate` is a deprecated alias the docs describe as a truth-rate control.
- Modules/files: engine/info-network.ts#knowledgeFlagReduction, #adjustedRiskRate, #rumourTruthRate; tools/registry/info-events.ts#attend_event; tools/registry/info-advice.ts#fidelityMultiplier.
- Representative findings: `rumour-reliability#RR-01` - knowledge flags only tighten advice precision; `rumour-reliability#RR-04` - info.rumours is never incremented; `rumour-reliability#RR-03` - rumourTruthRate is a deprecated no-caller alias.
- Fix sketch: consume flags in the gates their names claim (spray/compliance, storage rescue, hauling, resistance, credit) or reword the tool; increment or remove `rumours`; fix the docs.
- Acceptance: holding a flag changes a work-order eligibility or risk outcome; negative: double attendance still returns ALREADY_ATTENDED.
- Priority: P2 - misleading capability, no leak.

### K20. Consultation bookkeeping readouts disagree with enforcement (M1 L2; 3 findings across 1 audit)
- Root cause: status/alerts count lifetime requests while the cap is annual; ids use the mutable array length; the effective vet fee is not published.
- Modules/files: engine/consultation.ts#requestConsultation, #consultationAlerts, #cancelConsultation; tools/registry/consultation.ts.
- Representative findings: `paid-consultation#PC-01` - per-specialist counters are lifetime, but the cap is per year; `paid-consultation#PC-03` - consultation ids can collide after a cancellation; `paid-consultation#PC-05` - the vet's effective fee can differ from the published menu price.
- Fix sketch: compute counters for the current year (publish lifetime separately), use a persisted monotonic id, and quote the effective fee from the booking function.
- Acceptance: in year 2 a specialist with six year-1 requests reads 0/6 and a new request is accepted; negative: the seventh same-year request is still refused.
- Priority: P2 - budget mis-planning, no truth issue.

### K21. Imagery and subscription status readouts misstate expiry and coverage (L5; 5 findings across 2 audits)
- Root cause: `get_advice` alerts exclude expired retained reads, imagery alert severity is inverted, `stale` counts expiring readings, and subscription readouts label free sources as covered and quote an expiry one day late.
- Modules/files: engine/info-state.ts#adviceAlerts; engine/imagery.ts#imageryAlerts; tools/registry/imagery.ts; tools/registry/info-advice.ts#infoAdviceToolEntries; engine/info-subscriptions.ts#createActiveSubscription, #advisedVisitCostCents; tools/registry/info-economy.ts (subscribe).
- Representative findings: `information-staleness#ST-02` - get_advice alerts omit already-expired retained reads; `information-staleness#ST-03` - imagery alert severity is inverted (stale is low, expiring is medium); `information-staleness#ST-04` - get_imagery_status.stale counts expiring readings; `subscription-timeliness#SUB-02` - subscribe quotes an expiry one day later than the persisted expiry.
- Fix sketch: one expiry severity scale (expired above expiring), a separate `expiringSoon` count, expired-read alerts in get_advice, `coveredBySubscription` derived from actual coverage, and return the stored expiry.
- Acceptance: a stale imagery reading outranks an expiring one and subscribe's date equals the persisted expiry; negative: fresh reads produce no expiry alert.
- Priority: P2 - low-severity trust calibration only.

### K22. Advice handoff and documentation disagree with the implementation (L2; 2 findings across 1 audit)
- Root cause: the published handoff says `adviceReadId` while `buy_machine` reads `recommendationId`, and `get_advice` accepts and ignores `recommendationId`; `AdviceRead.errorBand` is documented as an upper bound though the producer says it is not.
- Modules/files: tools/registry/info-advice.ts (get_advice); tools/registry/machinery.ts#buy_machine; tools/registry-types.ts; engine/info-state.ts#AdviceRead; engine/info-network.ts#adviceObservation.
- Representative findings: `honest-advice-reader#AD-02` - documented equipment handoff says adviceReadId, but buy_machine reads only recommendationId; `honest-advice-reader#AD-03` - AdviceRead.errorBand is documented as an upper bound although the producer says it is not a bound.
- Fix sketch: accept `adviceReadId` aliases in buy_machine (or rename the published field), remove the ignored get_advice fallback key, and reword the band comment.
- Acceptance: buy_machine with adviceReadId applies a fresh read; negative: expired reads still return STALE_ADVICE and mismatched machines still VALIDATION_ERROR.
- Priority: P2 - alias/comment level, but the documented path is broken.

## Cross-cutting root causes
- Published run seed + stateless hash RNG - K1 (affects honest-advice, paid-consultation, rumour-reliability, owned-sensor; also cited in information-staleness notes).
- Advisory-only seams: computed record/verdict with no consumer - K4, K8, K18, K19, K7 (S6), K15 (FC-02), K16 (L4).
- Readouts derived from a different source than enforcement - K20, K21, K16, K9.
- Tool-name/argument resolution split across layers - K10, K22, K19 (RR-05).
- Bounded stores without retirement or overflow visibility - K9, K12.
- Missing fixed-seed end-to-end evidence (all audits source-verified only, "not re-probed") - K5 (P2/P4), K8 (S3/S7), K11, K14 (W7), K15, K1 (AD-04).

## Backlog overlap hints
- advice/subscription/sensor fidelity - likely overlaps CORE_BACKLOG modules: info-sensors (B184, B187, B192, B195, B197-B200, B752, B768, B776), input-market (B195, B198), contractor-capacity (B194).
- observability/fidelity - likely overlaps CORE_BACKLOG module: observe (B893, B922).
- wildlife hidden pressure - likely overlaps CORE_BACKLOG modules: wildlife, predation (B055).
- soil lab/imagery - likely overlaps CORE_BACKLOG modules: agronomy (B690), finance (B692), flower-enterprise (B693).
- forecast/rumour/advice - likely overlaps CORE_BACKLOG modules: weather (B725, B887, B888), info-sensors (B890, B891), observe (B893).
- sensor catalog/lifecycle - likely overlaps CORE_BACKLOG modules: automation (B724), catalog rows (B723, B732, B735).

## Context notes
- No audit produced a Critical finding; each audit defines its own severity scale, so cross-audit severity is per-report. All 16 audits are source-verified only - no runtime probe was executed.
- Richest evidence: observability-fidelity (9 findings), stance-freeze (7), hidden-pressure-threshold (7), advisor-standing (6), perturbation-roundtrip (6), soil-lab-latency (6), agent-memory-archival-recall (6).
- Claims marked resolved in the audits: forecast-skill-auditor's weather-only `ForecastVariable` suspicion (price is in the submission enum and scored against closes); honest-advice-reader's "unsupported topic returns free guidance" (topic validation now precedes the no-source return, so nonsense returns INVALID_TOPIC); information-roi notes subscriptions can be cash-positive after one covered visit and that sensor tightening does not buy irrigation information because exact moisture is already public.
- Cross-audit duplication to reconcile: information-staleness notes imagery hidden truth is reconstructible from the published seed (same defect as honest-advice AD-01/K1); information-roi defers the sensor/moisture issue to owned-sensor SN-04.
- Owner decisions needed: whether paid `get_advice` is exempt from fidelity (F5), whether `missing` is a real run-config level (F4), whether alias tools should be dispatchable or deleted (R1/R5), whether stance is a real input or the artifact should be renamed persona separability (S1), and whether `custom` stance should exist (S4).
- Audit inconsistencies: honest-advice AD-03 documents `errorBand` as an upper bound while the producer says it is not; owned-sensor SN-05 stores `accuracy` as 1 - noise but consumes it as noise.
