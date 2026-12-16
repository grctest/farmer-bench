# Flood machinery emergency — agent-readiness audit

Lens: floodwater threatening equipment and cold stores; opening and mitigating incidents
before rising water damages assets. Persona: an AI agent running one fixed-seed 365-day
season through the public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** Floods auto-open incidents, sandbagging protects structures and
night exposure really damages machines and cold stores, but exposure settles once per event
and protection lasts one night, so the mitigation loop is thinner than the hazard.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Incident status, flood risk and at-risk assets are readable. |
| 2 | Flood trigger | [02-flood-trigger.md](02-flood-trigger.md) | Flood is a calibrated, reachable event with a magnitude band. |
| 3 | Incident open | [03-incident-open.md](03-incident-open.md) | `createEventSystem` auto-opens a flood incident. |
| 4 | Mitigation | [04-mitigation.md](04-mitigation.md) | `respondToIncident` charges actions; sandbag sets daily protection. |
| 5 | Nightly progression | [05-nightly-progression.md](05-nightly-progression.md) | Night exposure and deadline loss are once-keyed. |
| 6 | Damage settlement | [06-damage-settlement.md](06-damage-settlement.md) | Machines/structures lose condition; NAV follows. |
| 7 | Profit | [07-profit.md](07-profit.md) | No paired flood-response lens. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
