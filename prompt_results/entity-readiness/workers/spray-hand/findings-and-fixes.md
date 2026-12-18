# Findings and fixes — `spray_hand` (minSkill 0.6)

Seed `farmbench-audit-sprayhand-01` · `standard` · one sprayer + hired hand · 365-day horizon. All findings below are **source-verified** re-derivations from the current tree; no runtime probe was run. Severity: Critical (none found) → High → Medium → Low.

## SPRAY-01 — Caller-supplied buffer value disables the buffer hard block (High)

- **Status:** OPEN (re-derived; this was the lead historical `SPRAY-01`).
- **Evidence:** `src/farmbench/tools/work-order-planning.ts#sprayLegalContextWithBuffer:455–458,536` reads caller `bufferMRequired`/`zoneBufferM`/`requiredBufferM` and passes it through as `legal.bufferM` with no state-derived floor. `src/farmbench/tools/work-order-label-checks.ts#checkZoneSprayBlocks:419–432` then spreads that value over `productLabel.bufferM`, so `applicationViolationReasons` (line 1545) / `checkApplicationLabel` (line 622) see a caller-chosen setback. `bufferM`/`buffer_m`/`buffer` also feed `legal.distanceToSensitiveM` via `callerDistanceRaw` (work-order-planning.ts:461–466,531–535) when no neighbour/water distance exists. These keys are advertised in `src/farmbench/tools/input-schema-fallbacks.json` for `spray_field`, and `runner/tool-validation.ts#ECHOED_SOURCE_ARG_KEYS` does not classify them as echoed, so the relaxation is silent. Source-derivable consequence: a real `BUFFER` violation can be booked as compliant; `BLOCKING_LABEL_REASONS` includes `BUFFER` and the default strict policy makes it a hard block, so the bypass defeats a compliance gate (money/quality then settle on an illegal pass).
- **Exact fix:** In `checkZoneSprayBlocks`, replace the unconditional override with `bufferM: Math.max(baseLabel.bufferM, ...(state-derived minimum)...)` and never lower the published label value; compute the state-derived minimum from `nearestSensitiveNeighbour(state)` geometry / catalog water setback, ignoring any caller value that is smaller (echo it in `ignoredArgs` through `withIgnoredArgs` at the `spray_field` handler). In `sprayLegalContextWithBuffer`, derive `bufferM` from state (label + neighbour/catalog geometry) and treat caller `bufferMRequired`/`zoneBufferM`/`requiredBufferM`/`bufferM` only as a *larger* advisory setback. Add the keys to `runner/tool-validation.ts#ECHOED_SOURCE_ARG_KEYS` (or the audited-keys table with disposition `echoed`) so a relaxed value is returned in `ignoredArgs`.
- **Positive regression:** A `spray_field` call with `bufferMRequired: 0` on a field 10 m from a sensitive neighbour / water body is refused `LABEL_VIOLATION` with reason `BUFFER` before any inventory is reserved; `ignoredArgs.bufferMRequired` shows the discarded value.
- **Negative regression:** No caller buffer keys (or a value ≥ the derived minimum) books and settles exactly as today; a field beyond the setback stays compliant.

## SPRAY-02 — Worker skill does not change spray application quality or drift risk (Medium)

- **Status:** OPEN (re-derived; historical `SPRAY-02`).
- **Evidence:** `src/farmbench/engine/workforce.ts#workerSkillFactor:1190–1209` has live callers only in `crop-completion-harvest.ts:1379` (harvest), `tools/livestock/registry-livestock.ts:1747` (milking) and `tools/registry/labor.ts:1251` — none in `crop-operations.ts#applySprayWorkOrder` (factors at :1016–1087 are setup, scouting, drift geometry and sub-label only) or `crop-interventions.ts#applySprayDriftComplaints` (:344–438, uses geometry + risk only). Skill does affect `certExamPassProbability` and the 0.6 specialty floor, so it gates *eligibility* but not physical outcome.
- **Exact fix:** In `crop-operations.ts#applySprayWorkOrder`, multiply `efficacyFactor` by a bounded `workerSkillFactor(state, order.operatorId)` (clamp to [0.8,1.05] so an owner/no-operator path stays neutral at 1) before it seeds crop quality; in `crop-interventions.ts#applySprayDriftComplaints`, scale `probability` by a published skill band (e.g. `1 + (1 - workerSkillFactor(...))`) so a low-skill hand raises complaint odds. Source both from the single `workerSkillFactor` authority; no new constant table.
- **Positive regression:** Holding weather, rate, setup and neighbour geometry fixed, a certified hand at skill 0.6 yields lower application efficacy and higher drift-complaint probability than a certified hand at skill 0.95.
- **Negative regression:** `W-owner`/unbound operator (factor 1) and equal-skill hands leave current settlement byte-identical.

## SPRAY-07b — Spray standing-duty hours are never booked, paid or fatigued (Medium)

- **Status:** OPEN residual of historical `SPRAY-07` (the *care-duty* half is resolved; see "Resolved since prior audit").
- **Evidence:** `src/farmbench/engine/workforce.ts#advanceSprayStandingDuties:596–691` advances `roundCount`, reliability and morale but writes no completion hours or pay; `dutyHoursForWorkerOnDay:948–974` filters only `state.extendedSystems.standingDuties`, not `sprayStandingDuties`; `labor-system.ts:667–681` derives duty hours solely from that function. A hand on a spray duty therefore reserves no published hours (`dutyHoursReservedForState:936` also reads care duties only) and is paid/fatigued only through work orders.
- **Exact fix:** Add a day-scoped `SprayDutyCompletion` seam (worker, year, day, status, `TASK_KIND_SPECS.spray.baseHours`) written by `advanceSprayStandingDuties` for `present`/`late` rounds; extend `dutyHoursForWorkerOnDay` to sum spray-duty completions for the same worker/day; include spray duties in `dutyHoursReservedForState`; gate `setSprayStandingDuty` with `workerWithinDailyShiftCap(state, worker, TASK_KIND_SPECS.spray.baseHours)` in addition to the existing per-assignee check; validate the seam in `state/invariants-extra.ts#assertStandingDutiesState`.
- **Positive regression:** A present spray-duty round adds 2 hours to the worker's daily `hoursWorkedToday`, accrues pay to `wagesPayableCents` at Night and shows `dutyCount` including the spray duty.
- **Negative regression:** No spray roster, or a `no_show` round, books zero hours/pay and leaves reliability/morale penalty behavior unchanged.

## SPRAY-05 — Provider description and planning doc misstate specialty/caller precedence (Medium)

- **Status:** OPEN (historical `SPRAY-05` documentation-drift branch; not the resolved certification gate).
- **Evidence:** `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` `spray_field` description (line 375) tells the agent the operator needs the spray_hand specialty "**plus**" both certifications, and that optional caller timing values "cannot waive an active state stamp" — but `scheduler/index.ts#operatorQualifiedForOperation:331–336` treats both certs as satisfying `spray_hand`, and `work-order-planning.ts:536` lets a caller buffer value waive the buffer gate (SPRAY-01). `lat.md/scheduler.md#sprayLegalContextWithBuffer` still says "numeric caller values take precedence over each derived value" while the current code gives state precedence for harvestDay/hoursSinceApplication/plantBack/distance.
- **Exact fix:** After SPRAY-01 is fixed, update the `spray_field` description to state that the two certifications satisfy the `spray_hand` mapping for binding, that `manage_workforce action=specialty` is still required for a *spray standing duty*, and that caller buffer/timing keys cannot lower a state-derived setback; update `lat.md/scheduler.md#sprayLegalContextWithBuffer` to "state-derived values take precedence; caller keys are overrides only where no state authority exists, and buffer keys are echoed as ignored". (This audit does not edit `lat.md`; the fix is recorded for the documentation owner.)
- **Positive regression:** An agent reading the tool description correctly binds a certified, un-specialized hand and does not send `bufferMRequired: 0` expecting a lawful relaxation.
- **Negative regression:** Descriptions of unrelated spray tools and all engine settlement are unchanged.

## SPRAY-04 — Label rate unit misnamed L/ac as lb/ac (Low)

- **Status:** OPEN (historical `SPRAY-04`).
- **Evidence:** `application-constraints.ts#ProtectionLabel.maxRateLPerAcre` (line 670) is copied verbatim into `ProductLabel.maxRateLbPerAcre` by `#protectionProductLabel:815`, while callers place a litres-per-acre value into `ApplicationConditions.rateLbPerAcre` (`work-order-label-checks.ts:154–156,458`) and warnings print "X lb/ac exceeds Y lb/ac" (`application-constraints.ts:558,1511`). The numeric comparison is internally consistent (L vs L), so the rate gate functions; only the unit name/type is wrong.
- **Exact fix:** Rename `ProductLabel.maxRateLbPerAcre` → `maxRateLPerAcre`, `annualMaxRateLbPerAcre` → `annualMaxRateLPerAcre`, `ApplicationConditions.rateLbPerAcre` → `rateLPerAcre`, `annualAppliedLbPerAcre` → `annualAppliedLPerAcre` across `application-constraints.ts`, `work-order-label-checks.ts`, and the warning strings; keep the numeric comparison unchanged.
- **Positive regression:** An over-rate warning reads "3 L/ac exceeds 2.5 L/ac" and still returns `MAX_RATE`.
- **Negative regression:** All other label reasons and settlement arithmetic are unchanged.

## SPRAY-08 — American-spelling `labor-management.ts` citation does not resolve (Low, documentation drift)

- **Status:** OPEN as documentation drift; the underlying authority is correct.
- **Evidence:** `ls src/farmbench/engine/labor-management.ts` fails; only `src/farmbench/engine/labour-management.ts` exists, and it solely exports `hireWorker` (`:22`), `hireMarketCandidate` (`:711`), `trainWorker` (`:508`). The stale citation survives in a historical report (`prompt_results/entity-readiness/workers/foreman/06-payroll-morale.md:11`); the current prompt deliberately keeps it visible.
- **Exact fix:** Update the stale citation in `prompt_results/entity-readiness/workers/foreman/06-payroll-morale.md:11` (and any lat.md reference, if present) to `src/farmbench/engine/labour-management.ts`; do not delete the old citation from prompt text.
- **Positive regression:** Every cited `labor-management.ts` path in current reports resolves to a real file.
- **Negative regression:** No source module is renamed or duplicated.

## Resolved since prior audit (verified in current source, do not re-report as open)

- **SPRAY-03** (setup quality advisory): `application-constraints.ts#sprayerCoverageFactor` is consumed at settlement in `crop-operations.ts#applySprayWorkOrder:1016` and feeds `sprayCoverageEfficacy:1081`; `work-order-label-checks.ts:222` warning is now a disclosure, not the only effect.
- **SPRAY-06** (cert pair substitutes for specialty): both certs remain mandatory (`operatorQualifiedForOperation:367–372`, `TASK_KIND_SPECS.spray.requiredCertifications`); certs satisfying the `spray_hand` mapping is documented intent in `lat.md/scheduler.md:63`. Only the provider description is stale (SPRAY-05).
- **SPRAY-07** care-duty half: day-scoped completions via `dutyHoursForWorkerOnDay:948` applied once at Night (`labor-system.ts:667–681`) and capped by `dailyLaborCycle` (1.5×); residual spray-duty half is SPRAY-07b above.
- Prompt-listed resolved items: dual certification gate, strict wind/rain hard block, typed `sprayDriftDecision` with `DRIFT_MIN_WIND_MS`/`MPH_PER_MS`, `windTowardSensitiveFromBearing`, `applicationConditionsFromGeometry` — all present with live callers.
- Prior **SPRAY-A1/A2**: changeover/rinsate live (`manage_sprayer`, `changeoverReason`, `disposeRinsate`); specialty-on-seam is the documented WorkerSeamState design.
