# Swine/pork farmer - v6 readiness audit

Prompt: `prompts/scenario-prompts/13-swine-pork-farmer.md`.

## Recorded setup

- Seed: `13`; ruleset `realism_v1`; opening `standard`; horizon 365 days / 1,460 ticks; livestock detail `individual`.
- Persona: swine only (plus feed growing/buying), live and processed pork sales, optional curing. No cattle/sheep/poultry/bees.
- Runtime: **not re-probed** - no dispatcher run, no provider, no test suite.

Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.

## Overall verdict

- Technical support: **Fully functional** on the traced loop (registered tools, shared sale gates, once-keyed processing and sale).
- Economic result: **Not established** - whether one 365-day swine cycle clears feed, housing, health and processing costs is not shown by source.

## Documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 Acquisition and housing | [stage-2-acquisition-housing.md](stage-2-acquisition-housing.md) | Fully functional |
| 3 Feeding and growth | [stage-3-feeding-growth.md](stage-3-feeding-growth.md) | Fully functional |
| 4 Breeding and health | [stage-4-breeding-health.md](stage-4-breeding-health.md) | Fully functional |
| 5 Welfare, housing, disposal | [stage-5-welfare-disposal.md](stage-5-welfare-disposal.md) | Fully functional |
| 6 Sale and processing | [stage-6-sale-processing.md](stage-6-sale-processing.md) | Fully functional |
| 7 Profit and repeatability | [stage-7-profit-repeatability.md](stage-7-profit-repeatability.md) | Technically supported; economics not established |
| - | [findings-and-fixes.md](findings-and-fixes.md) | 1 Low (F13-01 retained) |
| - | [verification.md](verification.md) | Symbols checked and limits |
