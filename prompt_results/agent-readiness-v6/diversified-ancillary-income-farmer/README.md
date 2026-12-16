# Diversified/ancillary-income farmer - v6 readiness audit

Prompt: `prompts/scenario-prompts/18-diversified-ancillary-income-farmer.md`.

## Recorded setup

- Seed: `18`; ruleset `realism_v1`; opening `standard`; horizon 365 days / 1,460 ticks; livestock detail `individual`.
- Persona: agritourism, field-to-energy, biogas/digester, ancillary/custom work - revenue from diversification, not crop/livestock yield.
- Runtime: **not re-probed** - no dispatcher run, no provider, no test suite.

Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.

## Overall verdict

- Technical support: **Fully functional** on the traced loop (registered tools, engine-derived revenue, once-keyed settlement, NAV buckets for structures and decommission liabilities).
- Economic result: **Not established** - the diversification revenue bands are provisional and no 365-day run was produced.

## Documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 Agritourism | [stage-2-agritourism.md](stage-2-agritourism.md) | Fully functional |
| 3 Field-to-energy | [stage-3-field-to-energy.md](stage-3-field-to-energy.md) | Fully functional |
| 4 Biogas | [stage-4-biogas.md](stage-4-biogas.md) | Fully functional |
| 5 Ancillary/custom work | [stage-5-ancillary-work.md](stage-5-ancillary-work.md) | Fully functional |
| 6 Monetization, exit, NAV | [stage-6-monetization-exit-nav.md](stage-6-monetization-exit-nav.md) | Fully functional |
| 7 Profit and repeatability | [stage-7-profit-repeatability.md](stage-7-profit-repeatability.md) | Technically supported; economics not established |
| - | [findings-and-fixes.md](findings-and-fixes.md) | No new findings reproduced |
| - | [verification.md](verification.md) | Symbols checked and limits |
