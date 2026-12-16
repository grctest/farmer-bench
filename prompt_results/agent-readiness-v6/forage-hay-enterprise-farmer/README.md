# Forage/hay enterprise farmer - v6 readiness audit

Prompt: `prompts/scenario-prompts/23-forage-hay-enterprise-farmer.md`.

## Recorded setup

- Seed: `23`; ruleset `realism_v1`; opening `standard`; horizon 365 days / 1,460 ticks; livestock detail `individual`.
- Persona: hay/forage as the product - establish, mow/rake/bale, cure, store, test, budget, feed or sell.
- Runtime: **not re-probed** - no dispatcher run, no provider, no test suite.

Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.

## Overall verdict

- Technical support: **Partially functional**. The single `manage_forage` tool, forage work orders, Night cure/spoilage, delayed lab results, budget and `sell_forage` are wired; ordinary Night spoilage consumes inventory without a matching ledger loss (F23-A).
- Economic result: **Not established** - no 365-day run; hay margins depend on seeded weather.

## Documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 Establishment | [stage-2-establishment.md](stage-2-establishment.md) | Fully functional |
| 3 Cutting and curing | [stage-3-cutting-curing.md](stage-3-cutting-curing.md) | Fully functional |
| 4 Baling and storage | [stage-4-baling-storage.md](stage-4-baling-storage.md) | Partially functional (F23-A) |
| 5 Budget, labs, use | [stage-5-budget-labs-use.md](stage-5-budget-labs-use.md) | Fully functional |
| 6 Sale | [stage-6-sale.md](stage-6-sale.md) | Fully functional |
| 7 Profit and repeatability | [stage-7-profit-repeatability.md](stage-7-profit-repeatability.md) | Technically supported; economics not established |
| - | [findings-and-fixes.md](findings-and-fixes.md) | 1 Low (F23-A retained) |
| - | [verification.md](verification.md) | Symbols checked and limits |
