# 11 — Farm security, theft and vandalism

FarmBench already books nightly theft and lets installed cameras reduce realized loss (`lat.md/finance-night.md#Transfers and compliance`, `lat.md/scheduler.md#Capital automation` → `installedSecurityCameras`). What is missing is the **proactive security layer**: patrols, lighting, alarms, access control and recovery work that an agent can decide to invest in and direct. This is a legitimate farm-operations concern and a distinct agentic decision.

## Implementation status

**Implemented (v1).** `src/farmbench/engine/farm-security.ts` adds four priced controls, paid patrols, bounded alarm events with investigation work, and a `theftDeterrenceFactor` that `theftNight` now uses to reduce realized theft loss. Tools: `install_security_control`, `run_security_patrol`, `raise_security_alarm`, `investigate_security_alarm`, `get_security_status`. See `lat.md/land-water.md#Farm security` and `tests/unit/engine/farm-security.test.ts`.

Not yet implemented: access control tied to worker/contractor identity, insurance claim effects, vandalism as a separate event, and multi-day sleep interruption (wake alerts remain zone/pen-only).

## What exists today

- `theftNight` settles losses; serviced security cameras reduce realized loss — `lat.md/finance-night.md#Transfers and compliance`, `lat.md/scheduler.md#Capital automation`.
- Fences, gates and barns as infrastructure assets with failures — `lat.md/land-water.md#Farm utilities`.
- Power/generator assets and outages — same section.
- Contractor capacity and reputation for hired help — `lat.md/machinery-labor.md#Contractor capacity`.

Missing: crime/vandalism as a decision-shaped risk with detection, prevention, response and recovery tasks.

## The gap

Real farm security involves:

- **Risk assessment** — which assets (fuel, machinery, grain, tools, livestock, pesticides) are attractive targets and where; using local crime/standing context.
- **Physical controls** — lighting, gates, locks, cameras, alarms, GPS trackers, and fencing; maintenance and power dependency (`powerAvailable`).
- **Patrols and presence** — scheduling a worker or guardian dog to check bins, barns and remote fields, especially at night, with exposure/safety implications.
- **Detection and response** — alarm notifications, deciding whether to investigate, call authorities, or pursue, with time pressure and personal-risk trade-offs.
- **Recovery and documentation** — police reports, insurance claims, serial-number records, and replacing stolen equipment, feeding `insuranceAppealDecision` and `theftNight`.
- **Vandalism and trespass** — crop damage, fence cutting, and neighbour disputes, connecting to `COMMUNITY_COMPLAINT_KINDS` (`lat.md/community-welfare.md#Community standing`).
- **Insider risk** — hiring and access control for workers/contractors, connecting to `lat.md/machinery-labor.md#Hiring, morale, and comp`.

## Why it matters for an AI agent

Security is a *risk-management investment* problem: spend on lights/cameras/patrols versus expected loss, under uncertainty and with diminishing returns. It also creates a safety/exposure trade-off (who investigates a nighttime alarm?). The existing camera-in-theft-night hook is the seed of this system, but it is currently a passive modifier rather than a decision.

## Implementation sketch

1. **State seam (`lat.md/state-seams.md`, `lat.md/state-model.md#Core and extensions`)**: optional `securityState` — installed controls per asset/site with condition and power link, alarm events, patrol schedule, and a bounded incident/loss history.
2. **Catalog (`lat.md/catalog-domains.md#Operations catalogs`)**: add `securityProfiles` — control costs, coverage, power draw, maintenance, deterrence factors, and asset attractiveness bands.
3. **Risk system (`lat.md/events-markets.md#Events`, `lat.md/simulation.md#Tick ordering`)**: on a dedicated RNG stream, roll attempted theft/vandalism by day, modulated by deterrence and local standing; resolve into `theftNight`-style losses only if controls fail.
4. **Work orders (`lat.md/scheduler.md#Work orders`, `lat.md/engine-support.md#Timing and task assignment`)**: `install_camera`, `install_light`, `patrol_site`, `check_alarm`, `file_police_report`, `replace_lock`, with safety gates and owner/worker exposure events.
5. **Tools (`lat.md/tool-catalog.md#Info, compliance, and systems`)**: `manage_security`, `set_patrol_schedule`, `get_security_status`; alarms become critical alerts in `buildObservation` (`lat.md/tools.md#Observations`) so they can interrupt sleep.
6. **Insurance and finance (`lat.md/information-programs.md#Insurance`, `lat.md/finance.md#Ledger`)**: documented controls lower premiums or make claims admissible; recovery posts through the ledger; vandalism fines/claims reuse `insuranceAppealDecision`.
7. **Community (`lat.md/community-welfare.md#Community standing`)**: add trespass/vandalism complaint kinds and effects on neighbour standing.
8. **Validity (`lat.md/validity.md#Exploits, metamorphic, and counterfactual`)**: verify that buying every control is not free profit and that ignoring security is punished in high-risk seeds.

## Accelerators

- `lat.md/scheduler.md#Capital automation` already models `installedSecurityCameras` feeding the night theft pass — generalise that hook rather than inventing a new loss path.
- `lat.md/land-water.md#Farm utilities` already has asset condition, power and failure semantics for gates/barns/silos — attach lights/cameras/locks to that inventory.
- `lat.md/community-welfare.md#Owner work capacity` already records hazardous actions and injuries, so night patrols have a ready exposure consequence.
- `lat.md/information-programs.md#Insurance` provides claim timing and appeal mechanics for recovery.

## Acceptance signals

- An agent that assesses risk and invests in proportion to it loses less to theft/vandalism than an agent that either ignores security or over-invests.
- Night alarms can interrupt sleep and require a worker/owner response with a safety cost.
- Security state is optional; runs without it preserve current theft-night behaviour and hashes.
