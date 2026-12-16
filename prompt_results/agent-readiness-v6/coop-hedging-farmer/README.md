# Co-op and price-hedging farmer - v6 readiness audit

Prompt: `prompts/scenario-prompts/21-coop-hedging-farmer.md`.

## Recorded setup

- Seed: `21`; ruleset `realism_v1`; opening `standard`; horizon 365 days / 1,460 ticks; livestock detail `individual`.
- Persona: co-op equity/calls, forwards/HTA, options/futures, negotiation, reputation and market-report timing.
- Runtime: **not re-probed** - no dispatcher run, no provider, no test suite.

Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.

## Overall verdict

- Technical support: **Fully functional** on the traced loop, with one Low caller-quantity fallback in negotiated sale settlement (F21-03).
- Economic result: **Not established** - hedging outcomes depend on the seeded market and no run was produced.

## Documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 Co-op | [stage-2-coop.md](stage-2-coop.md) | Fully functional |
| 3 Forward contracts | [stage-3-forward-contracts.md](stage-3-forward-contracts.md) | Fully functional |
| 4 Options and futures | [stage-4-options-futures.md](stage-4-options-futures.md) | Fully functional |
| 5 Negotiation and sale | [stage-5-negotiation-sale.md](stage-5-negotiation-sale.md) | Fully functional (Low F21-03) |
| 6 Reputation and collections | [stage-6-reputation-collections.md](stage-6-reputation-collections.md) | Fully functional |
| 7 Profit and repeatability | [stage-7-profit-repeatability.md](stage-7-profit-repeatability.md) | Technically supported; economics not established |
| - | [findings-and-fixes.md](findings-and-fixes.md) | 1 Low (F21-03 retained) |
| - | [verification.md](verification.md) | Symbols checked and limits |
