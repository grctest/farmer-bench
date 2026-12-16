# Produce holding grade decay — agent-readiness audit

Lens: perishable vegetable and fruit lots lose grade with holding time and clamp condition after
harvest. Persona: an AI agent running one fixed-seed 365-day season through the public tool
surface (no live model provider), restricted to perishable produce with a holding decision.

**Verdict: READY-WITH-GAPS.** Holding time, catalog profile, temperature/RH bands and clamp
condition all mutate the persisted lot at Night and settle at the outlets; weather does not reach
the held lot directly, and the storage slice has no projected grade.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Holding window, clamp condition and loss share readable. |
| 2 | Profile | [02-profile.md](02-profile.md) | Catalog produce profile by crop/handling class. |
| 3 | Decay | [03-decay.md](03-decay.md) | Night applies incremental value loss and grade. |
| 4 | Clamp | [04-clamp.md](04-clamp.md) | Cool/warm/wet/frozen scales root rot; produce uses temp/RH bands. |
| 5 | Profit | [05-profit.md](05-profit.md) | Grade settles at every outlet; no paired lens. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
