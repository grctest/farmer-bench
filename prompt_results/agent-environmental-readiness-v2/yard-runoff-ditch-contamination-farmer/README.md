# Yard-runoff ditch contamination — agent-readiness audit

Lens: rain on an uncontained yard routes effluent toward the ditch and raises contamination risk
through a single conveyance share. Persona: an AI agent running one fixed-seed 365-day season
through the public tool surface (no live model provider), restricted to a livestock yard beside
a ditch with containment as the edge.

**Verdict: NOT-READY (for this lens).** The routing helper is real and sediment reaches soil, but
the only Night caller hardcodes "contained" so routing never fires, no tool can change it, and
even a routed yard produces only a notice - no complaint, standing hit or fine.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | No yard containment state is readable. |
| 2 | Routing | [02-routing.md](02-routing.md) | Share derives from rain, containment and nutrients. |
| 3 | Conveyance | [03-conveyance.md](03-conveyance.md) | Conveyance reduces sediment loss, which reaches soil. |
| 4 | Consequence | [04-consequence.md](04-consequence.md) | Hardcoded containment; notice-only even if routed. |
| 5 | Profit | [05-profit.md](05-profit.md) | No priced consequence; no paired lens. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
