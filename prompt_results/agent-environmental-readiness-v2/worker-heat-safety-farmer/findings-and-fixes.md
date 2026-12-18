# Findings and fixes — worker heat safety (re-audit)

Verdict **READY-WITH-GAPS**: the hazard maths is live and a heat injury posts real workers-comp
cash, but the safety incident ledger is blind to heat/strain injuries (High), the exposure readout
still bypasses climate, the ergonomic certified discount is still 0.75, and several declared
certification gates are unreachable or unwired.

**No runtime probe was run in this re-audit.** No tests, check chain or 365-day season simulation
were executed; every finding below is **source-verified** in this checkout, or
**committed-artifact** where noted. Runtime behaviour is inferred from code, not observed.

## Resolved since previous audit

None of this folder's previous findings (F1–F6) is fully resolved. Two are partially resolved
(F3, F5); see the disposition table.

The prompt's three remediation claims *are* independently verified in current `src/`:

- **Night weather source** — `src/farmbench/engine/labor-system.ts:816–825` now resolves the Night
  heat factor through `weatherForStateRead({ seed, climate: state.climate, yearIndex, day })`.
- **Status PPE factor** — `src/farmbench/tools/registry/observe.ts#get_safety_status` now returns
  `ppe`, `ppeStock`, `ppe.factor`, `heatFactor` and per-worker `strainExposure`
  (`observe.ts:1456–1478`).
- **Incident under-booking** — `src/farmbench/engine/safety.ts#recordSafetyIncident` books the full
  `SAFETY_INCIDENT_COST_CENTS` (5,000) as a `professional_fees` debit, splitting the credit
  between `cash` and `accounts_payable` by affordability (`safety.ts:159–223`).

**Numbering caveat.** Those claims do not match this folder's numbering: the folder's F1
(`get_worker_exposure` raw weather) and F2 (ergonomic 0.75) are still open, and its F5 is the
incident readout, not under-booking. The prompt's "[Medium] `get_worker_exposure` still reads raw
`dailyWeather` and certified ergonomic mitigation is 0.75" caveat is confirmed below.

## Disposition of the previous findings

| Id | Title | Disposition | Evidence |
|---|---|---|---|
| F1 | `get_worker_exposure` reads raw weather | **Still present** | `registry/labor.ts:2099` still calls `dailyWeather(seed, state.clock.day)`; Night uses `weatherForStateRead` (`labor-system.ts:816–825`). |
| F2 | Ergonomic certified mitigation 0.75 vs. 0.5 | **Still present** | `safety-system.ts:32–34` literal `0.75`; `safety.ts:7–9` publishes 0.5. |
| F3 | No paired heat-safety lens | **Partially resolved** | A proxy-only `v6-worker-safety-ppe-farmer` lane now exists (`validity/persona-lanes.ts:99–105`); `COUNTERFACTUAL_LENSES` still has no worker-safety pair (`runner/lifecycle-drivers-environmental.ts:1613–1624`) and nothing measures a hot week. |
| F4 | Heat factor uncapped and humidity-blind | **Still present** | `safety-system.ts:73–76` has no cap and never reads `relativeHumidityPct`. |
| F5 | Incident readout is a count only | **Partially resolved** | `get_safety_status` publishes `SAFETY_INCIDENT` notices (`observe.ts:1488–1496`) but no structured rows, no per-worker missing certs, and it drops `WORKER_INJURY`/`WORKER_COMP_CLAIM`. |
| F6 | Safety gate ignores heat/fatigue/PPE | **Still present (partially mitigated)** | `safety.ts:72–101` remains certification-only; activation separately gates fatigue ≥ 90 and PPE (`registry-work-order-activation.ts:318–366`, `:490–532`) but not heat. |

## Open findings (severity ranked)

### High

#### H1 [High] Heat/strain injuries bypass the safety incident ledger and safety status

- **Where:** `src/farmbench/engine/labor-system.ts:244–309` (`rollInjury`),
  `:838–861` (injury branch and comp claim), `:1016–1063` (comp posting);
  `src/farmbench/engine/safety.ts:159–223` (`recordSafetyIncident`);
  `src/farmbench/tools/registry/observe.ts:1472` (`hazards`).
- **Why:** `state.safety.incidents` is written only by `recordSafetyIncident`, whose only callers
  are storage-explosion and bale-fire paths in `src/farmbench/engine/infrastructure-assets.ts`
  (`:2453`, `:2982`). A Night heat/strain injury increments a local `injuries` counter and pushes
  a workers-comp claim, but never the safety ledger. `get_safety_status` can therefore report
  `hazards: 0` while a hand is heat-injured, and its notice filter excludes `WORKER_INJURY` and
  `WORKER_COMP_CLAIM`. There is no per-incident record (category/day/worker/days lost/cost) for
  the dominant hazard of this lens, which blocks the agent from learning which hazard fired.
- **Fix:** In the `rolledInjury !== undefined` branch, call one shared writer (e.g.
  `recordWorkerSafetyIncident(state, { workerId, kind, severity, daysLost, costCents })`) that
  increments `state.safety.incidents`, appends a bounded incident row, and emits the notice.
  Publish those rows from `get_safety_status` and add `WORKER_INJURY` / `WORKER_COMP_CLAIM` to its
  notice filter. If bin/fire incidents must stay separate, rename `hazards` to
  `binFireIncidents` and add an `injuries` list instead of silently under-reporting.
- **Evidence:** source-verified.

### Medium

#### F1 [Medium] `get_worker_exposure` reads raw weather

- **Where:** `src/farmbench/tools/registry/labor.ts:2099`
  (`dailyWeather(seed, state.clock.day).tMaxC`); settlement at
  `src/farmbench/engine/labor-system.ts:816–825`.
- **Why:** `dailyWeather` applies no climate-regime temperature shift and no year index;
  `weatherForStateRead` applies the persisted regime. In a non-neutral regime the previewed heat
  factor differs from the settled one, so the agent plans against the wrong number. lat.md
  `weather#Daily weather` calls `weatherForStateRead` the single regime-aware resolver for every
  read path; this path bypasses it.
- **Fix:** `weatherForStateRead({ seed, climate: state.climate, yearIndex: state.clock.yearIndex,
  day: state.clock.day })`, falling back to `dailyWeather` only when it returns `undefined`.
- **Evidence:** source-verified.

#### F2 [Medium] Ergonomic certified mitigation is 0.75, incident is 0.5

- **Where:** `src/farmbench/engine/safety-system.ts#ergonomicInjuryRate` (`:32–34`, literal
  `0.75`) vs. `src/farmbench/engine/safety.ts#certifiedRateMultiplier` (`:7–9`, 0.5).
- **Why:** the same certificate buys two different reductions; a certified hand faces a different
  ergonomic risk than the published incident discount implies, and lat.md
  `environmental-systems#Worker safety` documents 0.5 as the hard rate cut.
- **Fix:** call `certifiedRateMultiplier(certified)` in `ergonomicInjuryRate`.
- **Evidence:** source-verified.

#### F4 [Medium] Heat factor is uncapped and humidity-blind

- **Where:** `src/farmbench/engine/safety-system.ts#heatInjuryFactor` (`:73–76`).
- **Why:** the factor grows without bound (2.04 at 45 °C) and ignores `relativeHumidityPct`,
  which `DailyWeather` already provides. A stress seed can produce an extreme rate with no
  ceiling evidence.
- **Fix:** cap at a published maximum and include a humidity/THI term.
- **Evidence:** source-verified.

#### F3 [Medium] No measured paired heat-safety lens

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`
  (`:1613–1624`); `src/farmbench/validity/persona-lanes.ts:99–105`.
- **Why:** the new `v6-worker-safety-ppe-farmer` lane is a proxy lot with declared 120,000 vs.
  40,000-cent values and no hot-week transform, incident count, cash cost or lost hours. The
  "hot week delta" is still inferred, not measured.
- **Fix:** add a `safety_ppe` / `safety_no_ppe` pair on a forced hot week with several workers, a
  NAV metric, and incident count / cash cost / lost hours in the output; regenerate the
  reference artifact.
- **Evidence:** source-verified (registry) + committed-artifact (lane declaration).

#### N2 [Medium] Heat-dome uplift never reaches the worker heat factor

- **Where:** `src/farmbench/engine/weather.ts:2098–2106` (`activeHeatDomeUpliftC` applied only
  with `events` + `tick`); `src/farmbench/engine/agronomy.ts:1267–1274` passes them;
  `src/farmbench/engine/labor-system.ts:816–825` and
  `src/farmbench/tools/registry/observe.ts:1462–1467` do not.
- **Why:** during an armed heat dome the agronomy tMax is raised by up to ~9 °C, while the injury
  roll and the status readout use the unraised tMax. The strongest heat event therefore does not
  raise worker heat hazard, and two subsystems disagree about the same day's temperature.
- **Fix:** pass `events: state.events` and `tick: clock.ticks` to the weather resolver in both the
  Night labour pass and `get_safety_status`, or add one shared `weatherForWorkerDay(state, seed)`
  helper so all worker reads match agronomy.
- **Evidence:** source-verified.

#### N3 [Medium] Safety inspection is a repeatable cash sink and its due logic is dead

- **Where:** `src/farmbench/tools/registry/labor.ts:2136–2211` (`schedule_safety_inspection`),
  `:2217–2258` (`complete_safety_inspection`); `src/farmbench/engine/safety.ts:244–266`
  (`safetyInspectionDue`), `:317–330` (per-year marker);
  `src/farmbench/engine/observe-alerts.ts:923–938`; `src/farmbench/engine/marketing-contracts.ts:174–189`.
- **Why:** each booking posts 5,000 cents, but the completion marker is once per crop year. Booking
  a second inspection on another day in the same year (or booking again after completing one)
  charges again with no benefit; completion does not check the booked `dueDay`; `safetyInspectionDue`
  has no production caller; and the alert warns from day 30 every year without reading the last
  inspection day. The marker's only downstream use is appeal/force-majeure evidence.
- **Fix:** refuse `schedule_safety_inspection` when `safetyInspectionMarker(yearIndex)` exists or an
  inspection item is already scheduled this year; validate `dueDay` in completion; make the alert
  call `safetyInspectionDue` with the persisted last inspection day.
- **Evidence:** source-verified.

#### N4 [Medium] `equipment_operation` certification gate has no live caller

- **Where:** `src/farmbench/engine/safety.ts:104–115` (`requiredSafetyCertification` returns
  `equipment_training` for `equipment_operation`); no caller anywhere in `src/` (grep), while
  machine activation only checks PPE (`src/farmbench/tools/registry-work-order-activation.ts:490–532`).
- **Why:** `certifiedRateMultiplier`/`isSafetyCertified` still treat any cert as a discount, but
  the declared machine-operation gate is never enforced, so a worker without
  `equipment_training` can operate machinery.
- **Fix:** call `evaluateWorkSafety({ task: 'equipment_operation', certifications })` in machine
  activation beside the PPE gate, or delete the `equipment_operation` variant if machine work is
  intentionally PPE-only.
- **Evidence:** source-verified.

#### N5 [Medium] `loader_operation` credential is ungrantable

- **Where:** `src/farmbench/engine/labor.ts:674` (`LOADER_TRAINING_CERTIFICATION =
  'loader_operation'`), `:698–757` (gate); `src/farmbench/engine/scheduler/machine-capability.ts`
  (`:446`, `:486–501`); `src/farmbench/engine/workforce.ts:1180–1187` (`CERT_EXAM_IDS`).
- **Why:** `loader_operation` is not an exam id, hire rejects declared certificates, and
  `trainWorker` never grants a credential. The loader safety gate therefore always returns
  `LOADER_TRAINING_REQUIRED` for a hired hand, so loader attachments are unreachable through
  earned certification.
- **Fix:** add `loader_operation` to `CERT_EXAM_IDS` (with a `WORKER_SPECIALTIES` skill floor), or
  remove the loader certification gate and rely on the existing machine/PPE gates.
- **Evidence:** source-verified.

#### N6 [Medium] `get_worker_exposure` is not grounded in the worker or the day

- **Where:** `src/farmbench/tools/registry/labor.ts:2085–2130`;
  `src/farmbench/engine/safety-system.ts#workerStrainExposure` (`:42–67`).
- **Why:** `workerId` is not validated: an unknown id returns a plausible `exposure` with the
  default 8-hour shift and zero fatigue (`worker?.shiftHours ?? 8`, `worker?.fatigue ?? 0`)
  instead of `UNKNOWN_WORKER`. Strain is previewed from `shiftHours`, while the Night roll uses
  the day's capped/accrued hours; unemployed workers are previewed too. Despite the description,
  the response omits fatigue, injury and illness.
- **Fix:** validate the id against the roster (and employment) and return `UNKNOWN_WORKER`; take
  hours from the same `approxDayHours` source as `rollInjury`; include `fatigue`, `injury` and
  `illness` in the exposure row; skip non-employed workers.
- **Evidence:** source-verified.

### Low

#### F5 [Low] Incident readout is still not a record

- **Where:** `src/farmbench/tools/registry/observe.ts#get_safety_status` (`:1472`,
  `:1481–1496`).
- **Why:** `hazards` is a bare count and `recentNotices` is text-only; there are no bounded
  incident rows with category/day/worker, and per-worker missing certifications with their
  enabling tool are still absent. `enablingTool` is only `buy_ppe`.
- **Fix:** publish structured incident rows and `missingCertifications` with
  `train_worker`/`manage_workforce certify` as enabling tools.
- **Evidence:** source-verified.

#### F6 [Low] Safety gate ignores heat, fatigue and PPE

- **Where:** `src/farmbench/engine/safety.ts#evaluateWorkSafety` (`:72–101`).
- **Why:** the gate remains certification-only. Activation separately refuses fatigue ≥ 90 and
  missing PPE, but heat is never a refusal and the gate itself offers no `rest_worker` hint.
- **Fix:** add heat/fatigue/PPE refusal reasons with `enablingTool: 'rest_worker'` or
  `'buy_ppe'`, keeping certification as the hard block.
- **Evidence:** source-verified.

#### N7 [Low] Owner exposure is outside the heat/injury loop

- **Where:** `src/farmbench/engine/labor-system.ts:695–708` returns for `ORG_OWNER_ID` before
  `rollInjury`; owner fatigue lives in `advanceOwnerWellbeingTick` (`:381–410`), not in
  `heatInjuryFactor`.
- **Why:** on an owner-only farm heat exposure never produces an injury, and the safety status
  derives strain from worker records rather than the owner's wellbeing seam, so the entire safety
  loop is unobservable until the first hire while the owner can work unbounded heat hours.
- **Fix:** either document the owner exemption explicitly in the safety status output, or feed
  owner wellbeing fatigue into the heat/strain readout and a bounded owner consequence.
- **Evidence:** source-verified.

#### N8 [Low] Injury kind is calendar-cycled and severity is decoupled from heat/PPE

- **Where:** `src/farmbench/engine/labor-system.ts:263` (`serious = !certified && fatigue > 60`),
  `:297–303` (`kinds[day % kinds.length]`).
- **Why:** a heat-driven draw can be labelled `sprain`/`laceration`, `heat_stress` appears on a
  fixed cadence, and days lost ignore heat, PPE and hours worked. The agent cannot attribute the
  outcome to the hazard it was managing.
- **Fix:** choose the kind from the hazard that fired (ergonomic → strain; heat-weighted incident
  → heat_stress/sprain) and derive severity/days lost from heat factor, PPE and certification.
- **Evidence:** source-verified.

#### N9 [Low] Heat is absent from the strain roll and from sub-8-hour shifts

- **Where:** `src/farmbench/engine/labor-system.ts:285` (`if (hoursWorked < 8) return undefined;`
  before the heat-weighted draw), `:264–283` (ergonomic roll has no heat);
  `src/farmbench/engine/safety-system.ts#ergonomicInjuryRate`.
- **Why:** a 6–7.9-hour shift has a strain hazard but zero heat hazard, while `get_safety_status`
  and `get_worker_exposure` publish a heat factor for it. Read and settle disagree, and heat never
  compounds repetitive-work strain.
- **Fix:** pass the heat factor into the ergonomic rate (or document that heat is incident-only),
  and make the readout show the effective hours band so the preview matches the roll.

#### N10 [Low] Certification discount is any-cert, not task-matched

- **Where:** `src/farmbench/engine/safety.ts#isSafetyCertified` (`:40–42`);
  `src/farmbench/engine/safety-system.ts:64`; `src/farmbench/engine/labor-system.ts:261`.
- **Why:** a worker holding only `cdl` receives the 0.5 incident and 0.75 ergonomic discounts on
  spray, heat and equipment work, even though the task gates require a different certificate.
- **Fix:** derive the discount from the certification required by the operation (or document the
  four certs as one generic safety credential and stop implying task matching).
- **Evidence:** source-verified.

#### N11 [Low] Dead safety authorities

- **Where:** `src/farmbench/engine/safety.ts#safetyHazardRate` (`:21–23`) and
  `src/farmbench/engine/labor.ts#loaderReturnToService` (`:764–773`).
- **Why:** both are exported but have no production caller (`safetyHazardRate` is only re-exported
  through the public API; the Night roll calls `safetyIncidentRate` directly). Two spellings of
  the same hazard authority invite divergence.
- **Fix:** delete them or wire them into the single call path.

#### N12 [Low] Safety constants are inline and uncalibrated

- **Where:** `src/farmbench/engine/labor-system.ts:287` (`0.0002` base rate);
  `src/farmbench/engine/safety-system.ts:37` (`0.00008`, cap `0.002`), `:75` (`0.08` heat slope),
  `:34` (`0.75`); `src/farmbench/engine/safety.ts:151` (flat 5,000-cent incident cost).
- **Why:** none is a named exported constant or carries a calibration citation, so a balance
  change cannot be reviewed against a source and the flat cost ignores severity.
- **Fix:** export named constants with provenance and price incident cost from severity/days lost.

#### N13 [Low] Work-window smoke/lightning status does not feed the worker hazard

- **Where:** `src/farmbench/engine/work-windows.ts#assessWorkWindow`;
  `src/farmbench/engine/labor-system.ts#rollInjury` (no work-window input);
  `src/farmbench/tools/registry/field-work.ts` refuses closed windows.
- **Why:** a smoke-restricted or lightning day refuses field-work orders but still lets
  `assign_task` outdoor chores run, and the injury roll is unchanged. The work-window read is not
  consumed by the safety system, though lat.md `weather#Work windows` is part of this lens.
- **Fix:** either gate outdoor chores on `assessWorkWindow` with the same `WORK_WINDOW_CLOSED`
  refusal, or add a smoke/lightning multiplier to `rollInjury`.

#### N14 [Low] `train_worker` description contradicts its handler and duplicates the exam path

- **Where:** `src/farmbench/tools/registry/labor-training.ts:30–31` (description: "A named
  certification is not granted here; it requires ... manage_workforce(action=certify)") vs.
  `:64–114` (handler calls `attemptCertification` when `certification` is supplied).
- **Why:** the tool can actually grant a certificate, and two tools now run the same paid seeded
  exam, so the documented authority is wrong and a retry can be driven from either surface.
- **Fix:** either remove the certification branch from `train_worker` (leaving
  `manage_workforce action=certify` as the single entry) or correct the description and delegate
  both tools to one shared handler.

## Verified working

- **source-verified** `heatInjuryFactor` feeds the Night injury roll from regime-aware weather
  (`labor-system.ts:816–825`, `:286–296`).
- **source-verified** `safetyIncidentRate` applies the certified discount, fatigue and the PPE
  clamp (`safety-system.ts:7–18`), and PPE stock is a persisted allocation
  (`labour-compliance.ts:185–205`).
- **source-verified** `evaluateWorkSafety` refuses uncertified spray/pesticide and out-of-exemption
  CDL haul assignments (`safety.ts:72–115`; `registry-work-order-activation.ts:380–402`).
- **source-verified** `recordSafetyIncident` posts a balanced cash/payable loss with a notice
  (`safety.ts:159–223`).
- **source-verified** hire refuses declared certificates, and caller `ppe`/`distanceKm` claims are
  ignored at activation (`registry/labor.ts:499–515`;
  `registry-work-order-activation.ts:498–575`).
- **source-verified** a Night injury removes the hand and posts a workers-comp cash claim
  (`labor-system.ts:1016–1063`; `labor.ts:499–510`).
