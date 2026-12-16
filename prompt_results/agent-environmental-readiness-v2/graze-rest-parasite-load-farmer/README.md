# Graze-rest parasite load — agent-readiness audit

Lens: graze days build paddock parasite load and rest days decay it, but the tracked load must
reach herd health to be a real force. Persona: an AI agent running one fixed-seed 365-day season
through the public tool surface (no live model provider), restricted to rotational grazing.

**Verdict: READY-WITH-GAPS.** Load accumulates, decays nightly and reaches intake, health and realized
loss in the herd tick; but gain uses planned animal-days, FEC ignores the paddock load, drenching
never lowers the pasture load, and no paired lens exists.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Paddock load, grazed and rested days are readable. |
| 2 | Accumulation | [02-accumulation.md](02-accumulation.md) | +0.05 per graze day, capped at 1. |
| 3 | Decay | [03-decay.md](03-decay.md) | 0.95 per rest day, nightly and on rotation. |
| 4 | Health reach | [04-health-reach.md](04-health-reach.md) | Intake factor, health penalty and realized loss are consumed. |
| 5 | Profit | [05-profit.md](05-profit.md) | No paired grazing lens; drench does not cut load. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
