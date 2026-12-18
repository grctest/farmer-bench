# Findings and fixes — label-compliant applicator farmer

Source-only audit. Seed not drawn; rulesetId `realism_v1`; opening scenario `standard`; horizon 365 days / 1,460 ticks. No dispatcher probe, no tests, no source modification. All findings below are **source-verified** unless tagged otherwise.

Severity ranking: Critical = core-loop blocker / state corruption / harness crash / money mint; High = advertised capability dead, materially misleading, economically exploitable, or major compliance gap; Medium = partial mechanic, hidden state, or material agent friction; Low = localized schema/document/helper drift.

## Resolved since prior audit

- **L-01 (High) — resolved, confirmed, not re-reported.** `src/farmbench/tools/work-order-label-checks.ts#strictLabelPolicy` now reads `legal?.labelPolicy ?? (state.runConfig as …)?.labelPolicy` and the result is ORed with the per-call `legal.strict` flag (lines 311–322, 433–434). The config-reading defect is gone. The remaining strict-by-default caveat is acknowledged in the prompt itself; the *new* finding LAB-02 below is strictly about the published/readout policy divergence and the unreachable priced path, not about the resolved config read.
- **Historical leads only:** `prompt_results/agent-readiness-v6/sprayer-hygiene-farmer/stage-6-label-gates.md` preserved SHF-10/SHF-11/SHF-13/SHF-20/SHF-26 as leads. Current source was re-derived independently: SHF-10's config half is resolved (above); SHF-11 is confirmed still open as LAB-01; SHF-13 (rejected bookings commit violations) is **resolved** — `createSprayWorkOrder` returns on blocks before `applySprayLabelChecks`; SHF-20 is confirmed still open as LAB-05; SHF-26 is confirmed still open as LAB-07. The sprayer-hygiene report is **historical**, not current evidence.

---

## LAB-01 — Caller legal distances/timings and buffer have no engine floor (High)

- **Status:** the prompt's still-open L-02, confirmed at its current symbol owners. **source-verified**.
- **Evidence:** `src/farmbench/tools/work-order-planning.ts#sprayLegalContextWithBuffer` reads caller `harvestDay`/`harvest_day`, `hoursSinceApplication`/`hours_since_application`, `plantBackElapsedDays`/`plant_back_elapsed_days`, `distanceToSensitiveM`/`distance_to_sensitive_m`/`bufferM`/`buffer_m`/`buffer` (lines 450–466) and returns them whenever no state-derived value exists (lines 516–535). Caller `bufferMRequired`/`zoneBufferM`/`requiredBufferM` become `legal.bufferM` (line 536). `src/farmbench/tools/work-order-label-checks.ts#checkZoneSprayBlocks` **replaces** the label buffer with that value (`bufferM: input.legal.bufferM`, lines 429–431), while `bufferMet` treats a missing distance as safe (`application-constraints.ts#bufferMet`, lines 332–344). These argument keys are declared in `src/farmbench/tools/input-schema-fallbacks.json#tools.spray_field`, so they are reachable through the public tool surface, not merely internal helpers.
- **Exact fix:** in `work-order-planning.ts#sprayLegalContextWithBuffer`, delete the caller fallbacks for the four timing/distance values (derive from state, otherwise omit so the checker's "unknown" branch applies) and stop emitting caller `bufferM` as a legal authority; in `work-order-label-checks.ts#checkZoneSprayBlocks`, replace the buffer override with a floor: `bufferM: Math.max(baseLabel.bufferM ?? 0, input.legal?.bufferM ?? 0)`, and clamp `distanceToSensitiveM` to the state-derived neighbour/water geometry. Add an engine-side floor in `application-constraints.ts#bufferMet` equal to the product label minimum so no caller path can fall below it. Echo any discarded caller keys in `ignoredArgs`.
- **Regression, positive:** field 5 m from water, label buffer 15 m, no caller keys → `BUFFER` block at both booking and activation.
- **Regression, negative:** same field with `bufferMRequired: 0`, `harvestDay: 365`, `hoursSinceApplication: 999`, `plantBackElapsedDays: 9999`, `distanceToSensitiveM: 9999` while state stamps say otherwise → still `BUFFER`/`PHI`/`REI`/`PLANT_BACK` blocked, and discarded keys echoed.

## LAB-02 — Published/standard policy is unreachable; priced label path is dead (High)

- **Status:** new finding; **source-verified**. Not a re-report of L-01's config read.
- **Evidence:** `work-order-label-checks.ts#strictLabelPolicy` returns `true` when nothing is configured (line 321); `sprayLegalContextWithBuffer` never emits `labelPolicy`, and no public setter writes `runConfig.labelPolicy` (grep across `src/farmbench`). `strict: false` cannot relax it because line 434 ORs the flag. **There are three disagreeing taxonomies:** (1) the `spray_field` description (registry/field-work.ts:375) advertises "standard prices ... pass strict to hard-block"; (2) `application-constraints.ts#sprayLabelPolicy('standard')` — published by `get_field_status` (`registry/observability.ts:1214`) and `scout_field` (`registry/field-work.ts:995`) — already lists POLLINATOR, MAX_RATE, RUP_UNCERTIFIED and INVERSION in `hardBlockedReasons` via `COMPLIANCE_CRITICAL_LABEL_REASONS` (lines 155–162, 189–192), contradicting the tool's advertised pricing; (3) the tool's standard branch actually blocks only `BLOCKING_LABEL_REASONS` (the five legal-mirror reasons), and `observe.ts#buildObservation` publishes `labelGateInputs.strict: true` (line 452) — the opposite of `sprayLabelPolicy`'s default `mode: 'standard'`. Consequence: POLLINATOR, MAX_RATE, ANNUAL_RATE, RUP_UNCERTIFIED, WIND_SPEED, DRIFT_OFF_TARGET, RAINFAST and INVERSION hard-block by default instead of being booked with a priced violation/warning, and `applySprayLabelChecks`' priced branches for those reasons are effectively unreachable.
- **Exact fix:** make the four surfaces share one authority. Either (a) change `strictLabelPolicy` to `return configured === 'strict'` and derive blocks from `sprayLabelPolicy(configured ?? 'standard').hardBlockedReasons` (removing the parallel `BLOCKING_LABEL_REASONS`/`STRICT_BLOCKING_LABEL_REASONS` sets), then honour `strict:false` as an explicit downgrade; or (b) keep strict-by-default but change `sprayLabelPolicy()`'s default to `'strict'`, update the `spray_field` description and `lat.md/tool-domains.md`, and expose a public setter for `runConfig.labelPolicy` so an agent can actually select the advertised standard path. Add a tool result field stating the effective policy.
- **Regression, positive:** default run, flowering field with farm colonies → result matches the published policy (standard: priced `spray_pollinator` violation + efficacy cut and order books; strict: `LABEL_VIOLATION` with `POLLINATOR`).
- **Regression, negative:** explicit `strict: false` under a previously strict config produces the standard outcome; explicit `strict: true` still blocks. `get_field_status.sprayLabelPolicy.mode` equals the gate's effective mode in both cases.

## LAB-03 — Drift direction convention differs between the label gate and settlement (High)

- **Status:** new finding; **source-verified**. No runtime probe.
- **Evidence:** `application-constraints.ts#windTowardSensitiveFromBearing` uses `downwind = (windDirectionDeg + 180) % 360` and compares the target bearing to that (lines 68–82), so it treats `windDirectionDeg` as "wind from". `weather.ts#driftDepositionFactor` computes `alignment = bearingDifferenceDeg(targetBearing, windDirectionDeg)` and zeroes deposition beyond 90° (lines 1664–1681), so it treats `windDirectionDeg` as travel direction. `crop-interventions.ts#applySprayDriftComplaints` builds the neighbour target from the neighbour bearing and uses that deposition helper to decide the complaint and its `sprayComplaintMagnitude` (lines 378–424). Source-derived consequence: the neighbour protected by the label's `DRIFT_OFF_TARGET` cut is not the neighbour charged with a `SPRAY_DRIFT_COMPLAINT` standing debit and efficacy loss; they are opposite bearings for the same seed/day. Hail (`weather.ts#hailSwathForDay`, line 1602) also uses the travel-direction reading, confirming two conventions in one codebase.
- **Exact fix:** introduce one `windTravelBearingDeg(windDirectionDeg)` helper in `application-constraints.ts`, adopt the meteorological "from" convention everywhere, use it in `driftDepositionFactor` (`bearingDifferenceDeg(targetBearing, windTravelBearingDeg)`) and in `hailSwathForDay`, and have `windTowardSensitiveFromBearing` call the same helper. Alternatively, if "to" is authoritative, flip the `+180` in the label gate; either way add a unit test asserting that the neighbour the gate blocks is the neighbour that receives deposition.
- **Regression, positive:** wind from 0° (travel 180°), sensitive neighbour at 180° → label gate `DRIFT_OFF_TARGET` blocks; if forced through, deposition/complaint targets the 180° neighbour.
- **Regression, negative:** neighbour at 0° with wind from 0° → no `DRIFT_OFF_TARGET` block and deposition ≈ 0 (no complaint).

## LAB-04 — `get_drift_risk` advisory disagrees with the hard-blocking spray gate (High)

- **Status:** new finding; **source-verified**.
- **Evidence:** `src/farmbench/tools/registry/community.ts#get_drift_risk` (lines 1922–1953) accepts `bufferM`, applies it to `driftComplaintRisk(..., bufferM)`, and publishes `sprayDriftDecision(risk)`. `driftBufferMitigationFactor` (`community.ts` ~line 970) reduces risk by up to 50% with the reported setback. The `spray_field` pre-gate (`registry/field-work.ts` lines 391–415) calls `driftComplaintRisk(state, {windMs, windDirectionDeg}, cropId)` with **no** buffer argument (default 0) and hard-refuses `PRECONDITION_FAILED/DRIFT_RISK_EXCEEDED` when `sprayDriftDecision` says HOLD. `SPRAY_DRIFT_RISK_TOLERANCE` is 0.25. An agent that reads the advisory with the labelled buffer can therefore see PROCEED and then be refused.
- **Exact fix:** have both paths call one helper, e.g. `sprayDriftDecisionFor(state, field, seed, { bufferM: state-derived label buffer })`; the read tool must publish the **same** buffer and risk as the gate (or clearly label its mitigated number as `settlementInput: false` and withhold the PROCEED/HOLD verdict). Remove caller `bufferM` from the advisory verdict path, or echo it in `ignoredArgs` and compute the verdict unmitigated.
- **Regression, positive:** risk 0.251 unmitigated, labelled buffer 20 m at 1.5 km → both advisory and `spray_field` return HOLD/`PRECONDITION_FAILED` (or both PROCEED if mitigation is adopted by the gate).
- **Regression, negative:** caller `bufferM: 1000` cannot turn a gated HOLD into an advisory PROCEED while the gate still uses zero buffer.

## LAB-05 — Annual spray-rate accumulator never resets (Medium)

- **Status:** historical SHF-20 reconfirmed; **source-verified**.
- **Evidence:** `src/farmbench/engine/crop-operations.ts#applySprayWorkOrderCore` lines 1121–1125 only ever add to `field.sprayRateByProduct`; `work-order-label-checks.ts` lines 156, 393 and 460 read it as `annualAppliedLbPerAcre`; no caller in `src/farmbench` clears it at a year boundary (grep). `application-constraints.ts#ApplicationConditions` documents the field as "Rate already applied this season".
- **Exact fix:** key the accumulator by crop year (e.g. `sprayRateByProductByYear[yearIndex]`) or reset it in the year-rollover owner alongside other field history, and update the zoned accumulator in `spatial-nutrients-spray-health.ts` the same way. Keep a bounded series so invariants cover it.
- **Regression, positive:** day 350 spray 2.0 L/ac of a 5.0 L/ac annual-max product; after rollover to year+1 day 1, another 4.0 L/ac is allowed.
- **Regression, negative:** within the same season, 2.0 + 4.0 L/ac still returns `ANNUAL_RATE`.

## LAB-06 — REI override consequence misses owner-operated farms; `reiEntryOutcome` is dead (Medium)

- **Status:** new finding; **source-verified**.
- **Evidence:** `registry-work-order-activation.ts` lines 782–815 apply `reiOverrideConsequence` only to `state.labour.workers` matching `operatorId`; with no labour seam (default opening) or owner binding (`W-owner`, exempt from certification), the violation and notice persist but no fatigue/morale/injury is recorded. `crop-interventions.ts#reiEntryOutcome` (lines 457–489), the documented unified REI-entry gate, has no live caller (grep across `src/farmbench`).
- **Exact fix:** call `reiEntryOutcome` from `activateOperationWorkOrder` with the resolved `overrideMode`/`acknowledgedBy`, then apply its `consequence` to either the matched worker or the owner wellbeing seam (`extendedSystems.wellbeing`) so a supervisor override always books fatigue/injury; delete or wire the duplicate `reiOverrideConsequence` call site so there is one authority.
- **Regression, positive:** owner-only farm, `supervisorOverride` with logged id during REI → violation + notice + owner fatigue/injury persisted.
- **Regression, negative:** no override during REI → `SAFETY_BLOCK`, no worker/owner consequence, order stays paused.

## LAB-07 — `STAGE_WINDOW` has no block or price path (Medium)

- **Status:** historical SHF-26 reconfirmed; **source-verified**.
- **Evidence:** `application-constraints.ts#applicationViolationReasons` pushes `STAGE_WINDOW` (lines 1532–1539) and `checkApplicationLabel` refuses it (lines 598–609), but `work-order-label-checks.ts#violationKindForLabelReason` maps it to `undefined` via `.otherwise`, and `BLOCKING_LABEL_REASONS`/`STRICT_BLOCKING_LABEL_REASONS` do not contain it. `fungicide-blight` publishes `stageWindow: ['vegetative','flowering']` and a call outside that window books silently.
- **Exact fix:** add `STAGE_WINDOW` to `violationKindForLabelReason` (e.g. `spray_stage`) and to `STRICT_BLOCKING_LABEL_REASONS` alongside `STAGE_CUTOFF`; if the stage window is label-authoritative, also add it to `LEGAL_MIRROR_LABEL_REASONS` so the engine and tool taxonomies agree.
- **Regression, positive:** `fungicide-blight` on potato at `grain_fill` in a strict run → `LABEL_VIOLATION` with `STAGE_WINDOW`.
- **Regression, negative:** same product at `flowering` → no stage-window block; in standard mode an out-of-window pass books with a `stage_cutoff`-style priced violation.

## LAB-08 — L/ac label numbers published as lb/ac (Low)

- **Status:** new finding; **source-verified**.
- **Evidence:** `application-constraints.ts#protectionProductLabel` assigns `maxRateLbPerAcre: label.maxRateLPerAcre` (line 815) and `annualMaxRateLbPerAcre: label.annualMaxRateLPerAcre` (816–818) with no unit conversion; `get_crop_protection_label` publishes both the raw `...LPerAcre` fields and the mislabeled `productLabel` (w3-read-tools.ts 241–247), while the catalog note says "engine label maximum 2.5 L/ac" (`crop_protection.json:12`). The checker is numerically self-consistent because both sides hold L values, so no rate is actually mispriced.
- **Exact fix:** rename the `ProductLabel` fields to `maxRateLPerAcre`/`annualMaxRateLPerAcre` across `checkApplicationLabel`, `applicationViolationReasons` and all consumers, or apply a documented L→lb conversion at the boundary; update `get_crop_protection_label` to publish a `rateUnit: 'L/ac'` field.
- **Regression, positive:** label read for `herbicide-broadleaf` reports `maxRateLPerAcre: 2.5` with `rateUnit: 'L/ac'`.
- **Regression, negative:** a call at 3.0 L/ac still returns `MAX_RATE` in both checker and public tool.

## LAB-09 — `spray_field` description reverses caller/derived timing precedence (Low)

- **Status:** new finding; **source-verified**.
- **Evidence:** `registry/field-work.ts#fieldWorkToolEntries` description for `spray_field` (line 375) says "optional caller timing values override the derived ones but cannot waive an active state stamp"; `work-order-planning.ts#sprayLegalContextWithBuffer` gives derived state values precedence (lines 516–535) and only uses caller values when no stamp exists. An agent may believe it can override a derived PHI/REI/plant-back value when it cannot.
- **Exact fix:** rewrite the sentence to "timing/legal values are derived from persisted field state; caller values are only used when no state stamp exists and never waive an active stamp" (and apply LAB-01's floor).
- **Regression, positive:** description text matches derived-precedence behavior; agent can plan from the published sentence.
- **Regression, negative:** caller `harvestDay` different from the pending harvest `dueDay` never changes the PHI decision.

---

## Severity summary

| ID | Severity | One-line |
| --- | --- | --- |
| LAB-01 | High | caller timing/distance fallbacks and caller-replaceable buffer with no engine floor (L-02) |
| LAB-02 | High | standard/priced policy advertised and published but gate defaults strict; priced path dead |
| LAB-03 | High | drift direction inverted between label gate and deposition/complaints |
| LAB-04 | High | `get_drift_risk` mitigated verdict disagrees with the hard-blocking gate |
| LAB-05 | Medium | annual rate accumulator never resets across years |
| LAB-06 | Medium | REI override consequence skips owner; `reiEntryOutcome` dead |
| LAB-07 | Medium | `STAGE_WINDOW` silently booked |
| LAB-08 | Low | L/ac published as lb/ac |
| LAB-09 | Low | spray description reverses caller/derived precedence |

Critical: 0. High: 4. Medium: 3. Low: 2.

No source, test, catalog, configuration or `lat.md/` file was modified during this audit.
