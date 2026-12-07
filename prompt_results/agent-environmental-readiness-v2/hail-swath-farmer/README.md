# Hail-swath farmer — agentic readiness audit

Audit of whether **wind-driven hail swaths** work end-to-end through
FarmBench's public tool surface over a full 365-day season: swath geometry,
per-field intensity, stage-weighted damage, response, settlement and profit.

Persona: an AI agent playing one seeded season, reading wind direction and
swath geometry, understanding that some fields sit under the swath and others
do not, and using per-field exposure to focus scouting and replant effort. The
edge is spatial hail exposure, not fertility, irrigation or marketing.

## Design references

- `lat.md/weather.md` — Field weather (hail swaths, wind).
- `lat.md/spatial-realism.md` — per-field spatial variation.
- `lat.md/crops.md` — Yield and harvest (hail damage factors).
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — field/observation tools.

## Stage documents

| # | Stage | Document |
|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) |
| 2 | Swath geometry | [02-swath-geometry.md](02-swath-geometry.md) |
| 3 | Per-field intensity | [03-per-field-intensity.md](03-per-field-intensity.md) |
| 4 | Damage | [04-damage.md](04-damage.md) |
| 5 | Response | [05-response.md](05-response.md) |
| 6 | Settlement | [06-settlement.md](06-settlement.md) |
| 7 | Profit | [07-profit.md](07-profit.md) |

## Findings

Severity-ranked findings and fixes: [findings-and-fixes.md](findings-and-fixes.md).
Verification method and limits: [verification.md](verification.md).

## Headline verdict

**Partially ready.** A directional swath exists and applies per-field
multipliers, and hail damage reaches stand quality. But the per-field promise
is undermined by a **0.3 background intensity share** that damages every field
during a hail event, **two parallel swath implementations** that can disagree,
and a **free `set_field_microclimate` tool** that lets the agent zero its own
hail risk. Damage is also under-calibrated against the published stage band.
