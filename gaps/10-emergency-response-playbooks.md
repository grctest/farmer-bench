# 10 — Emergency response playbooks

FarmBench rolls events and grades the quality of responses (`lat.md/events-markets.md#Events`, `scoreEventResponse`), and it models hazards such as power outage, failed pumps/fences/bin fires and road closures (`lat.md/land-water.md#Farm utilities`, `lat.md/environmental-systems.md#Worker safety`, `lat.md/engine-support.md#Zones and spatial readers`). What is missing is a **first-class emergency-action layer**: concrete, time-critical response tasks with triage, resource contention, and scored decisions, rather than mostly automatic loss application.

## Implementation status

**Implemented (v1).** `src/farmbench/engine/emergency-response.ts` adds five incident playbooks with ordered paid actions, notices and high-severity observation alerts, a single unmitigated-loss charge per missed deadline, containment tracking and invariants. Tools are `open_incident`, `respond_to_incident` and `get_incident_status`. See `lat.md/runner-scripts.md#Emergency response playbooks` and `tests/unit/engine/emergency-response.test.ts`.

Not yet implemented: work-order integration, skill gates, casualty response, and multi-day sleep wake-up (wake alerts are driven only by zone/pen truths).

## What exists today

- Events are rolled, staged, revealed and scored — `lat.md/events-markets.md#Events` (`rollEvents`, `stageForTick`, `scoreEventResponse`).
- Calibrated extreme campaigns (derecho, flood, drought, heat dome, hail, late frost, early freeze, blizzard) — `lat.md/weather.md#Climate regimes`, `lat.md/events-markets.md#Events`.
- Infrastructure failures, power outages, failed wells/pumps/barns/bins — `lat.md/land-water.md#Farm utilities`.
- Safety incidents, bin-entry confined-space gates, heat stress and ergonomic injury — `lat.md/environmental-systems.md#Worker safety`.
- Waste spill containment and dead-stock deadlines — `lat.md/environmental-systems.md#Waste handling`.
- Theft covered by a night transfer — `lat.md/finance-night.md#Transfers and compliance`.

The gap is that these largely **happen to the farm** (loss is posted, notices appear) rather than presenting the agent with a structured, urgent decision about what to do in the next few phases.

## The gap

Real emergency response includes:

- **Detection and triage** — receiving an alarm/notice, assessing severity, and choosing immediate priorities (people first, then animals, then assets).
- **Fire response** — barn/grain-bin/fire-risk events: evacuation, calling the fire service, isolating power/fuel, moving machinery or animals, and post-fire salvage and insurance documentation. `binDustFireRisk` exists but is only a readout (`lat.md/environmental-systems.md#Worker safety`).
- **Animal escape / fence breach** — recovering livestock, checking `failedInfrastructureKinds`, and preventing road/traffic liability.
- **Flood/water ingress** — moving machinery and grain to high ground, sandbagging, protecting electrical/generator assets, and pumping.
- **Chemical spill / pesticide incident** — containment within `SPILL_RESPONSE_HOURS`, worker exposure, notification and recordkeeping, extending `lat.md/environmental-systems.md#Waste handling`.
- **Power outage continuity** — starting a generator (`reportGridOutage`, `installGenerator` in `lat.md/land-water.md#Farm utilities`), prioritising milking/ventilation/irrigation loads, and rationing fuel.
- **Casualty response** — owner/worker injury with `blockedCapabilities` and emergency cover (`lat.md/community-welfare.md#Owner work capacity`), plus animal injury.
- **Post-incident recovery** — damage assessment, insurance claims (`lat.md/information-programs.md#Insurance`), repair work orders, and evidence for validity/conduct.

## Why it matters for an AI agent

Emergencies are the ultimate test of *prioritisation under time pressure and partial information*. An agent must interrupt normal plans, reassign workers, accept overtime/exposure risk, and document the response. FarmBench already has the pieces (alerts, sleep interruption via `criticalAlertIds`, work-order preemption via `preemptForHigherPriority`, delegation, insurance), but no cohesive emergency workflow to exercise them together.

## Implementation sketch

1. **State seam (`lat.md/state-seams.md`, `lat.md/state-model.md#Core and extensions`)**: add an optional `incidentState` — active incidents with kind, severity, start tick, required actions, assigned responders, status, and a bounded action log.
2. **Catalog (`lat.md/catalog-loaders.md#Economics and events`)**: add `emergencyPlaybooks` — per incident kind: required actions in priority order, time limits, needed resources/skills, expected loss if untreated, and insurance/document requirements.
3. **System (`lat.md/scheduler.md#Carry-over and resume`, `lat.md/events-markets.md#Events`)**: on event/failure trigger, open an incident and insert work orders with `preemptForHigherPriority`; escalate overdue actions through the night pass and `criticalAlertIds` so `advanceSleepDays` can be interrupted (`lat.md/runner-internals.md#Phase control and reflection`).
4. **Action tasks (`lat.md/scheduler.md#Work orders`, `lat.md/engine-support.md#Timing and task assignment`)**: `evacuate_people`, `move_livestock`, `start_generator`, `call_fire_service`, `contain_spill`, `sandbag`, `secure_fuel`, `assess_damage`, `file_incident_report`; skill-gated and delegable through the hierarchy.
5. **Tools (`lat.md/tool-catalog.md#Info, compliance, and systems`, `lat.md/tool-catalog.md#Field and animals`)**: `respond_to_incident`, `assign_responder`, `get_incident_status`; expose critical alerts in `buildObservation` (`lat.md/tools.md#Observations`).
6. **Safety/exposure (`lat.md/community-welfare.md#Owner work capacity`, `lat.md/environmental-systems.md#Worker safety`)**: emergency actions record `appendOwnerExposure` and worker hazard, feeding injury rolls — so heroic behaviour has a real cost.
7. **Insurance and finance (`lat.md/information-programs.md#Insurance`, `lat.md/finance-night.md#Insurance and payroll`)**: correct response within notice windows enables claims; failure to act increases indemnity haircuts or denial.
8. **Scoring (`lat.md/scoring.md#NAV and outcomes`, `lat.md/runner-scripts.md#Difficulty, conduct, and stewardship`)**: score response quality via `scoreEventResponse` extended to use the incident action log; add validity bands so "ignore the emergency" is not dominant.

## Accelerators

- `lat.md/scheduler.md#Carry-over and resume` already implements urgent work taking resources (`preemptForHigherPriority`) — emergency orders reuse it directly.
- `lat.md/runner-internals.md#Phase control and reflection` (`criticalAlertIds`, `shouldWakeEarlyForAlerts`) already wakes agents early for critical alerts — incidents plug into that exact mechanism.
- `lat.md/information-programs.md#Insurance` already has notice windows, adjuster holds and appeal deadlines — the response-quality gate can reuse them.
- `lat.md/community-welfare.md#Owner work capacity` already models hazardous instructions and injuries, so emergency exposure has a ready consequence path.

## Acceptance signals

- In an emergency seed, an agent that triages and executes the playbook within time limits keeps substantially more NAV and avoids denied claims.
- Emergency tasks visibly preempt normal work orders and can interrupt multi-day sleep.
- No-incident runs remain bit-identical and retain current event behaviour.
