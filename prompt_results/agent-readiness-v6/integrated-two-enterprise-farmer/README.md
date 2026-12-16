# Integrated two-enterprise farmer - v6 readiness audit

Prompt: `prompts/scenario-prompts/19-integrated-two-enterprise-farmer.md`.

## Recorded setup

- Seed: `19`; ruleset `realism_v1`; opening `standard`; horizon 365 days / 1,460 ticks; livestock detail `individual`.
- Chosen pair: cattle + crop forage (forage -> herd -> manure -> fields), with the bees + crop pollination seam cross-checked where its symbols are shared.
- Runtime: **not re-probed** - no dispatcher run, no provider, no test suite.

Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.

## Overall verdict

- Technical support: **Partially functional**. Both domains coexist, advance in canonical order and share capacity; the forage feed-budget alerts are disconnected from actual herd consumption/ration state (F19-02).
- Economic result: **Not established** - no 365-day run.

## Documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 Shared input | [stage-2-shared-input.md](stage-2-shared-input.md) | Fully functional |
| 3 Partner enterprise work | [stage-3-partner-work.md](stage-3-partner-work.md) | Fully functional |
| 4 Return flow | [stage-4-return-flow.md](stage-4-return-flow.md) | Fully functional |
| 5 Work-order interaction | [stage-5-work-order-interaction.md](stage-5-work-order-interaction.md) | Fully functional |
| 6 Sales | [stage-6-sales.md](stage-6-sales.md) | Fully functional |
| 7 Profit, invariants, repeatability | [stage-7-profit-invariants.md](stage-7-profit-invariants.md) | Technically supported; economics not established |
| - | [findings-and-fixes.md](findings-and-fixes.md) | 1 Medium (F19-02 retained) |
| - | [verification.md](verification.md) | Symbols checked and limits |
