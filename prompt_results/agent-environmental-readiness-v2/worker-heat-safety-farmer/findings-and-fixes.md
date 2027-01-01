# Findings and fixes

Audit of `prompts/environmental-prompts/58-worker-heat-safety-farmer.md` against the
current tree, 2026-12-29. Evidence classes: `source-verified` and `runtime-probed`
(probes in `probes/`).

> Numbering note: these F-numbers are fresh for this pass. The "Current implementation
> notes" in the prompt describe an earlier remediation (night weather source, status
> PPE factor, incident under-booking); those three are re-verified as resolved below.

## Confirmed resolved from the matching audit

- **Night weather source** — the Night labour roll reads the regime-aware weather
  via `weatherForStateRead`
  ([labor-system.ts:855](../../../src/farmbench/engine/labor-system.ts#L855)) and
  `heatInjuryFactor` from that value.
- **Status PPE factor** — `get_safety_status` publishes `ppe.factor` from
  `ppeStatus`; probe shows 1 → 0.8 after `buy_ppe gloves`.
- **Incident under-booking** — `recordSafetyIncident` posts the full
  `SAFETY_INCIDENT_COST_CENTS = 5_000` with a `cash` credit and only the shortfall
  to `accounts_payable`; probe shows the 5,000 c cash delta and ledger posting.

## Findings (severity ranked)

### F1 — High — Worker heat injuries never reach the incident record

- **Evidence:** `runtime-probed` (hot-week probe: 0 incidents; `get_safety_status`
  hazards unchanged) + `source-verified`.
- **What:** The Night injury roll emits `WORKER_INJURY` and `WORKER_COMP_CLAIM`
  notices ([labor-system.ts:883](../../../src/farmbench/engine/labor-system.ts#L883),
  [labor-system.ts:1091](../../../src/farmbench/engine/labor-system.ts#L1091)) and
  settles workers-comp cash, but it never increments `state.safety.incidents`.
  `recordSafetyIncident` ([safety.ts:159](../../../src/farmbench/engine/safety.ts#L159))
  is called only from `engine/infrastructure-assets.ts` (dust explosion line 2670,
  bale combustion line 3192). `get_safety_status` filters `recentNotices` to
  `SAFETY_INCIDENT|ROAD_RESTRICTED|LABEL_VIOLATION|REGULATORY_BLOCK`
  ([observe.ts:1590](../../../src/farmbench/tools/registry/observe.ts#L1590)), so
  worker injury notices are invisible there too.
- **Why it matters:** the lens says temperature/fatigue/PPE/certifications must reach
  "real injury rates, incident records and cash". Injury rate and cash are live;
  the incident record is not, and `get_safety_status` reports `hazards: 0` on a farm
  that had a heat injury.
- **Fix:** in `engine/labor-system.ts`, after `rolledInjury` is produced, add the
  incident to the record (call `recordSafetyIncident(withInjury, { category:
  rolledInjury.kind, detail: ... })` or bump `state.safety.incidents` and emit a
  `SAFETY_INCIDENT` notice). Add `WORKER_INJURY` and `WORKER_COMP_CLAIM` to the
  `recentNotices` filter in `tools/registry/observe.ts` (order 56).

### F2 — High — Night injury/strain rolls are unreachable on seed 1

- **Evidence:** `runtime-probed` (draw scan in `probe-hot-week.seed1.out`).
- **What:** Max possible incident rate (41 °C, fatigue 100, PPE 0.35, uncertified) is
  `0.0002408`; max ergonomic rate (18 h, fatigue 100, PPE 0.2, uncertified) is
  `0.000384`. Over all 365 days the minimum seeded draw for W-1 is `0.00303`
  (injury) / `0.00823` (ergonomic) and for W-4 `0.000149` (day 39, heat factor 1 →
  rate 0.00014). Across W-1..W-4, **zero** days would fire even at max hazard.
  A hot week therefore always produces 0 injuries.
- **Why it matters:** the hazard maths is live but the mechanic never bites, so a
  season cannot be lost to heat. It also makes the outcome unobservable to an agent.
- **Fix:** calibrate the Night base rate in `runtime` configuration /
  `rollInjury` (`safetyIncidentRate(certified, 0.0002, ...)` in
  `engine/labor-system.ts`) — e.g. base ~0.01–0.03 with the heat multiplier, or
  accumulate a per-day exposure hazard. Report-only: the audit did not change
  constants.

### F3 — Medium — `get_worker_exposure` reads raw `dailyWeather`

- **Evidence:** `runtime-probed` (day 96: safety heat 1.512 vs exposure heat 1.0;
  days 150/151 1.52/1.448 vs 1.0) + `source-verified`.
- **What:** `tools/registry/labor.ts:2172` uses
  `dailyWeather(seed, state.clock.day).tMaxC` (raw generator), while settlement
  (`labor-system.ts:855`) and `get_safety_status` use the regime-aware
  `weatherForRunDay`. On seed 1 day 96 the raw value is 27.9 °C vs 38.4 °C
  regime-aware.
- **Fix:** replace with `weatherForStateRead({ seed, climate: state.climate,
  yearIndex: state.clock.yearIndex, day: state.clock.day })`.

### F4 — Medium — Certified ergonomic mitigation is 0.75, not the published 0.5

- **Evidence:** `runtime-probed` (`ergonomicRatio: 0.75`, `incidentRatio: 0.5`).
- **What:** `ergonomicInjuryRate` hard-codes `(certified ? 0.75 : 1)`
  ([safety-system.ts:38](../../../src/farmbench/engine/safety-system.ts#L38)),
  while `certifiedRateMultiplier` returns 0.5
  ([safety.ts:7](../../../src/farmbench/engine/safety.ts#L7)) and the docs state a
  certified operator halves the hazard rate.
- **Fix:** use `certifiedRateMultiplier(certified)` in `ergonomicInjuryRate`.

### F5 — Medium — One-off chore hours do not feed the Night hazard roll

- **Evidence:** `source-verified`.
- **What:** `assign_task` records `choreHoursToday` on the worker seam (daily-cap
  only). The Night `bookedHours` is
  `max(operatorHoursWorkedOnDay(...), orderHours + dutyHours)`
  ([labor-system.ts:795-810](../../../src/farmbench/engine/labor-system.ts#L795));
  `operatorHoursWorkedOnDay` reads `hoursWorkedToday` (work-order ticks only) and
  `dutyHours` is standing-duty completions only. A 10 h `assign_task` chore on a
  40 °C day produces no strain and no heat hazard.
- **Fix:** include the day's `choreHoursToday` (seam-keyed by `choreHoursTodayDay`)
  in `bookedHours` in `engine/labor-system.ts`.

### F6 — Low — `get_safety_status` orientation gaps

- **Evidence:** `runtime-probed` (`probe-orientation-heat.seed1.out`).
- **What:** no certification-coverage summary; the incident counter is keyed
  `hazards` while the companion tool uses `incidents`; `enablingTool` is a single
  string (`buy_ppe`) with no hint for `manage_workforce` (certify) or
  `schedule_safety_inspection`.
- **Fix:** add `incidents`, `certificationCoverage`, and an `enablingTools` map to
  the `get_safety_status` payload in `tools/registry/observe.ts`.

### F7 — Low — `strainExposure` uses scheduled `shiftHours`, not worked hours

- **Evidence:** `source-verified` + `runtime-probed` (0.00016 reported for a worker
  who had worked 0 hours).
- **What:** `workerStrainExposure` passes `worker?.shiftHours ?? 8`
  ([safety-system.ts:61](../../../src/farmbench/engine/safety-system.ts#L61)).
- **Fix:** accept an optional `hoursWorked` argument (default `shiftHours`) and
  have callers pass the day's booked hours (`operatorHoursWorkedOnDay`).

### F8 — Low — `safetyInspectionDue` has no production caller

- **Evidence:** `source-verified` (`rg safetyInspectionDue` finds only the
  definition + tests).
- **What:** the exported due predicate
  ([safety.ts:244](../../../src/farmbench/engine/safety.ts#L244)) is unused; the
  alert path in `engine/observe-alerts.ts:1154` re-implements the cadence from the
  marker and `SAFETY_INSPECTION_INTERVAL_DAYS`, so the last-completion day cannot
  shift the due date.
- **Fix:** call `safetyInspectionDue` from `observe-alerts.ts` with the last
  completion day derived from the `safety_inspection_done:<year>` marker.

### F9 — Low — `recordSafetyIncident` has no agent tool and posts to `professional_fees`

- **Evidence:** `source-verified` (only infrastructure callers) + `runtime-probed`
  (probe call shows the ledger posting).
- **What:** there is no public `report_safety_incident`-style tool; the cost is
  booked to `professional_fees` rather than a labour/safety account; the notice id
  `NOTICE-SAFETY-{year}-{day}-{incidents}` is not once-keyed.
- **Fix:** expose a tool (or the F1 settlement wiring), consider a dedicated
  `worker_safety` account, and use `uniqueNoticeId` for the notice.

## Stage-to-finding map

| Stage | Findings |
|---|---|
| 1 Orientation | F1, F6, F7 |
| 2 Heat response | F3, F4 |
| 3 Strain and mitigation | F4, F5, F7 |
| 4 Assignment gate | F1, F9 |
| 5 Outcome | F1, F2, F3, F5 |


## Implementation status

Implemented 2026-12-30. Targeted evidence comes from
`tests/unit/engine/worker-heat-safety-readiness.test.ts` (new) plus the existing
targeted safety/observe suites listed in [verification.md](verification.md).

| Finding | Severity | Status | Files / symbols | Targeted evidence |
|---|---|---|---|---|
| F1 — Worker injuries never reach the incident record; worker notices filtered out | High | Implemented and verified | `engine/labor-system.ts#advanceLabourDay` (increments `state.safety.incidents`, emits `SAFETY_INCIDENT`); `tools/registry/observe.ts#observeToolEntries` (order 56 notice filter adds `WORKER_INJURY`/`WORKER_COMP_CLAIM`) | `worker-heat-safety-readiness.test.ts` ("Night injury roll records an incident and files safety notices") + `safety-waste-depth.test.ts` |
| F2 — Night injury/strain rolls unreachable | High | Implemented and verified | `engine/labor-system.ts` (`NIGHT_INJURY_BASE_RATE = 0.01`, shared by `rollInjury` and `injuryRiskFor`); heat multiplier also applies to the strain branch | `worker-heat-safety-readiness.test.ts` finds a Night injury under seed `hot-safety-0` at fatigue 100 and asserts the injury/notice/incident; `summer-heat-spike-readiness.test.ts` passes |
| F3 — `get_worker_exposure` reads raw `dailyWeather` | Medium | Implemented and verified | `tools/registry/labor.ts#laborToolEntries` (order 49.85) now reads `weatherForStateRead` with a regime-aware `weatherForRunDay` type fallback | `worker-heat-safety-readiness.test.ts` ("get_worker_exposure heat factor matches the regime-aware safety read" on day 96) |
| F4 — Certified ergonomic mitigation 0.75, not 0.5 | Medium | Implemented and verified | `engine/safety-system.ts#ergonomicInjuryRate` uses `certifiedRateMultiplier(certified)` | `worker-heat-safety-readiness.test.ts` ("certified operators halve the ergonomic strain rate"); updated `v6-livestock-physiology.test.ts` ratio expectation to 0.5 |
| F5 — Chore hours excluded from Night hazard roll | Medium | Implemented and verified | `engine/labor-system.ts` `bookedHours` adds `choreHoursForWorkerOnDay(...)` | `worker-heat-safety-readiness.test.ts` ("chore hours feed the Night injury roll") |
| F6 — `get_safety_status` orientation gaps | Low | Implemented and verified | `tools/registry/observe.ts` order 56 adds `incidents`, `certificationCoverage`, `enablingTools` | `worker-heat-safety-readiness.test.ts` ("get_safety_status publishes incidents, coverage and enabling tools") |
| F7 — `strainExposure` uses scheduled shift hours | Low | Implemented and verified | `engine/safety-system.ts#workerStrainExposure` takes optional `hoursWorked`; `observe.ts` and `registry/labor.ts` pass `operatorHoursWorkedOnDay + choreHoursForWorkerOnDay` | `worker-heat-safety-readiness.test.ts` ("workerStrainExposure uses worked hours instead of scheduled shift") |
| F8 — `safetyInspectionDue` has no production caller | Low | Implemented and verified | `engine/observe-alerts.ts#namedDeadlines` derives the last completion day from the `safety_inspection_done:<year>` marker plus its `SAFETY_INSPECTION_DONE` notice and calls `safetyInspectionDue` | `worker-heat-safety-readiness.test.ts` ("inspection deadline uses safetyInspectionDue cadence") |
| F9 — Incident notice id not once-keyed; no agent caller; cost account | Low | Implemented and verified (account unchanged) | `engine/safety.ts#recordSafetyIncident` uses `uniqueNoticeId`; agent facing incident posting is closed by the F1 settlement wiring. Cost remains on the existing `professional_fees` chart account (adding a new account would change the frozen chart/ledger surface). | `safety-waste-depth.test.ts` ("record → count + notice"); F1 test above |
| Stage 2 heat-in-strain-branch proposal | Medium | Implemented and verified | `engine/labor-system.ts#rollInjury` and `#injuryRiskFor` multiply the ergonomic rate by `heatFactor` for shifts ≥ 6 h | `summer-heat-spike-readiness.test.ts` ("hot day emits a worker heat alert and projects the real heat risk") |

No findings remain blocked. The pre-fix probe outputs under `probes/` are kept as
historical evidence and were intentionally not regenerated.
