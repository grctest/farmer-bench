# Wind-drift-downwind-exposure farmer — agentic readiness audit

Audit of **continuous wind speed × direction × distance** drift exposure through
FarmBench's public tool surface over a 365-day season: setback, deposition,
spray decision, neighbour exposure, consequence and profit.

Persona: an AI agent playing one seeded season, reading continuous wind and
direction, computing setback and deposition from distance, and scheduling
spraying to avoid drifting onto downwind neighbours. Edge = drift timing, not a
binary label gate.

## Design references

- `lat.md/weather.md` — Field weather (wind speed and direction).
- `lat.md/compliance-trade.md` — label setbacks, off-target rules, complaints.
- `lat.md/community-welfare.md` — neighbour exposure, standing, complaints.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — spray and observation tools.

## Stage documents

| # | Stage | Document |
|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) |
| 2 | Setback | [02-setback.md](02-setback.md) |
| 3 | Deposition | [03-deposition.md](03-deposition.md) |
| 4 | Spray decision | [04-spray-decision.md](04-spray-decision.md) |
| 5 | Neighbour exposure | [05-neighbour-exposure.md](05-neighbour-exposure.md) |
| 6 | Consequence | [06-consequence.md](06-consequence.md) |
| 7 | Profit | [07-profit.md](07-profit.md) |

## Findings

[findings-and-fixes.md](findings-and-fixes.md) · Verification:
[verification.md](verification.md).

## Headline verdict

Original verdict -> enhanced verdict: **Partially ready -> Partially ready** (unchanged). Enhancement pass: 8 confirmed / 1 corrected / 0 invalidated / 0 new. WD-01 was re-scoped: only the two settlement call sites pass the `distance * 2` override; the bee and observation callers use the 2000 m default.

**Partially ready.** Risk and deposition are continuous functions of wind,
direction and distance, and complaints really mutate neighbour standing. But
there are **multiple drift authorities that disagree** (binary label gate vs
continuous risk, two tolerances, regional vs field wind), and the deposition
distance-decay is **neutralised** by the way `maxDistanceM` is passed, so
distance stops mattering beyond ~1 km. The continuous model exists but is not
the one that decides.
