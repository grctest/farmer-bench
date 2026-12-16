# Warm-winter vernalization failure — agent-readiness audit

Lens: a warm winter fails the chilling requirement so a winter crop never joints and heads,
independent of calendar GDD. Persona: an AI agent running one fixed-seed 365-day season through
the public tool surface (no live model provider), restricted to a winter crop.

**Verdict: READY-WITH-GAPS.** Chilling is weather-derived and really gates GDD and stage, but a
365-day run cannot reach the year-offset winter-wheat harvest, and no vernalization
counterfactual exists.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Field status exposes chilling hours and satisfied flag. |
| 2 | Chilling accrual | [02-chilling-accrual.md](02-chilling-accrual.md) | 24 h/day below the soil band, partial share above. |
| 3 | Development gate | [03-development-gate.md](03-development-gate.md) | Unsatisfied stands clamp to vegetative and scale GDD. |
| 4 | Provisional haircut | [04-provisional-haircut.md](04-provisional-haircut.md) | Planting-window winter-survival factor is live at planting. |
| 5 | Recovery | [05-recovery.md](05-recovery.md) | Replant works, but the winter-wheat harvest is out of window. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
