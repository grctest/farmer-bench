# Controlled drainage retention — agent-readiness audit

Lens: a blocked tile outlet retains a growing share of rainfall, delaying drainage and field
reopening after rain. Persona: an AI agent running one fixed-seed 365-day season through the
public tool surface (no live model provider), restricted to tile-drained fields.

**Verdict: READY-WITH-GAPS.** Retention is state-derived and consumed by the field weather tick,
and outlet tools mutate state; but a blocked outlet uses a fixed 0.25 derate, and no paired
wet-spell lens exists.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Outlet mode, blocked flag, coefficient, trafficability readable. |
| 2 | Retention | [02-retention.md](02-retention.md) | 0.35 → 0.6 over 30 days, bounded. |
| 3 | Physics | [03-physics.md](03-physics.md) | Retention raises the ponding threshold; coefficient derates. |
| 4 | Reopening | [04-reopening.md](04-reopening.md) | Trafficability follows retained water. |
| 5 | Profit | [05-profit.md](05-profit.md) | No paired outlet-management lens. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
