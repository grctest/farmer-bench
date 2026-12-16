# Perennial orchard/vineyard farmer - v6 readiness audit

Prompt: `prompts/scenario-prompts/17-perennial-orchard-vineyard-farmer.md`.

## Recorded setup

- Seed: `17`; ruleset `realism_v1`; opening `standard`; horizon 365 days / 1,460 ticks; livestock detail `individual`.
- Persona: perennial block establishment, care, yield, monetization and exit within one scored year.
- Runtime: **not re-probed** - no dispatcher run, no provider, no test suite.

Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.

## Overall verdict

- Technical support: **Partially functional**. The block tool group, windows, NAV structure and sale/exit paths are implemented, but a new apple/grape/peach/cherry block cannot bear inside the one-year horizon (F17-01), so the persona is a structural dead end except for the one-year strawberry profile.
- Economic result: **Not established** for multi-year blocks by arithmetic impossibility; the strawberry profile is provisional-priced.

## Documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 Establishment | [stage-2-establishment.md](stage-2-establishment.md) | Fully functional |
| 3 Annual care | [stage-3-annual-care.md](stage-3-annual-care.md) | Fully functional |
| 4 Yield path | [stage-4-yield-path.md](stage-4-yield-path.md) | Fully functional |
| 5 Monetization | [stage-5-monetization.md](stage-5-monetization.md) | Fully functional for bearing blocks |
| 6 Exit | [stage-6-exit.md](stage-6-exit.md) | Fully functional |
| 7 Profit and boundary | [stage-7-profit-boundary.md](stage-7-profit-boundary.md) | Not established (F17-01) |
| - | [findings-and-fixes.md](findings-and-fixes.md) | 1 High (F17-01 retained) |
| - | [verification.md](verification.md) | Symbols checked and limits |
