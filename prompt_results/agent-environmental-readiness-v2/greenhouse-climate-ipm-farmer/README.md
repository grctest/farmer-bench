# Greenhouse climate IPM — agent-readiness audit (prompt 57)

Lens: a protected structure's vent, heat and closed modes integrate outside weather into
humidity, disease pressure, beneficial releases and nightly energy cash. Persona: an AI agent
running one fixed-seed 365-day season through the public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** The seam is created, advanced and settled from state every Night
(including owner-only farms), humidity blends outside weather and disease/energy settle. But
the `manage_greenhouse` provider schema cannot name a field or tune the climate, a
climate-managed house pays both the flat protected-structure energy and the mode energy, and
the degree-hour reset left its 600-point pressure scale uncalibrated.

No runtime probe was run in this re-audit; it is a static source/docs audit.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Mode/humidity readable; fault partial; no climate energy rate. |
| 2 | Mode changes | [02-mode-changes.md](02-mode-changes.md) | Enable/set mutate; Night charges mode energy, but base energy also posts. |
| 3 | Night integration | [03-night-integration.md](03-night-integration.md) | Outside RH blended twice, regime-blind; 78% threshold reachable. |
| 4 | Scouting and release | [04-scouting-and-release.md](04-scouting-and-release.md) | Releases are paid and real; the sticky count is a heat proxy. |
| 5 | Heat carry | [05-heat-carry.md](05-heat-carry.md) | Per-night degree-hours reach quality, but at ≤1.25% of the cap. |

See [findings-and-fixes.md](findings-and-fixes.md) for severities and exact fixes.

## Findings at a glance

- Previous audit: 1 resolved (F3), 1 partially resolved (F1), 3 still present (F2, F4, F5).
- New: 10 (2 High, 5 Medium, 3 Low).
- High: `manage_greenhouse` schema drops `fieldId`/`setpointC`/`targetHumidityPct`;
  protected-structure energy stacks with climate-mode energy.

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none); **historical** = CHANGELOG/lat.md past change.
