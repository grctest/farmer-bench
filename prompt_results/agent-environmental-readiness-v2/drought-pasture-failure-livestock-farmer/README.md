# Drought-pasture-failure livestock farmer — agentic readiness audit

Narrow lens: declared drought and pasture failure — raised per-head water demand,
withered pasture, feed reserves and forage disaster aid deciding survival over a
full 365-day season.

Static audit of `src/` and `lat.md/` (no live model provider, no shell execution).

## Stages

1. [Orientation](01-orientation.md) — drought status, water demand, pasture, reserve cover.
2. [Drought declaration](02-drought-declaration.md) — `createLivestockSystem`, `isEventActive` wiring.
3. [Water demand](03-water-demand.md) — the 1.5x per-head multiplier and reserve consumption.
4. [Pasture failure](04-pasture-failure.md) — `isPastureGrowingSeason`, `paddockGrowthKgHa`.
5. [Feed reserves](05-feed-reserves.md) — cover days and drought mortality.
6. [Forage disaster aid](06-forage-disaster-aid.md) — `FORAGE_DISASTER_EVENTS`, `evaluateDisasterAid`.
7. [Profit](07-profit.md) — is drought preparation rewarded over a fixed-seed year?

## Summary

- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Verdict

Partial (original) -> **Partial** (enhanced; no verdict change). The nightly tick does apply the drought water multiplier and the pasture
withering, and disaster aid is a real, capped, deduplicated settlement. But the
drought authority is split: a drought *regime* scales pasture and water demand
while `droughtSeverityForState` and disaster aid see only an actual `drought`
*event*, and the herd/stock-water readouts bypass the multiplier.

Enhancement pass: 8 confirmed, 0 corrected, 0 invalidated, 1 new. The new finding is that `get_disaster_aid_status` is documented as pre-filing but only lists events that already have a complete filing. Runtime not re-probed.
