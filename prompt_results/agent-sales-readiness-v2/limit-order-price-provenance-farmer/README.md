# Limit-order-price-provenance farmer - agent sales readiness audit

Lens: two documented price surfaces - limit/stop fills and catalog provenance
for base prices - may both be dead. Fixed evidence setup: seed 1 (`--seed 1`),
current ruleset, standard opening scenario, horizon 365 days. Runtime is **not
re-probed**; every claim is source-verified.

## Overall verdict

**Partially functional.**

- Technical result: the limit surface is **live**, not notice-only.
  `place_limit_order` parks a resting order (`src/farmbench/tools/registry/markets.ts:366-420`)
  and `settleLimitOrdersNight` fills it at the engine spot quote on the Night
  close, settling real cash through `sellSpotLot` and recording buyer standing
  (`src/farmbench/engine/market-system.ts:1685-1835`, called at `:559`).
  Base prices at run creation come from the catalog with per-crop provenance
  (`src/farmbench/engine/scenario.ts:638-665`, `:776`), not the code literals
  alone (`src/farmbench/engine/markets.ts:464-480`).
- Economic result: residual defects are order lifecycle bugs (the due year is
  not persisted, so a cross-year expiry fires immediately; ids can collide
  after a fill), a missing stop-order surface, and the fact that neither the
  provisional nor the source register backs the market base prices.

Counts: Critical 0, High 0, Medium 3, Low 1 (see
[findings-and-fixes.md](findings-and-fixes.md)).

## Files

- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-order-placement.md](stage-2-order-placement.md)
- [stage-3-fill-engine.md](stage-3-fill-engine.md)
- [stage-4-base-prices.md](stage-4-base-prices.md)
- [stage-5-provenance-registers.md](stage-5-provenance-registers.md)
- [stage-6-caller-price-rejection.md](stage-6-caller-price-rejection.md)
- [stage-7-settlement.md](stage-7-settlement.md)
- [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
