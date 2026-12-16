# Supplier-standing shock-hedger farmer - v6 readiness audit

Prompt: `prompts/scenario-prompts/119-supplier-standing-shock-hedger-farmer.md`.

## Recorded setup

- Seed: `119`; ruleset `realism_v1`; opening `standard`; horizon 365 days / 1,460 ticks; livestock detail `individual`.
- Runtime: **not re-probed** - no dispatcher run, no provider, no test suite.

Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.

## Overall verdict

- Technical support: **Fully functional**. SUP-01 is resolved (quote and order share `inputAvailability`/stock caps) and the hold/clear path is registered.
- Economic result: **Not established** - the value of standing and shock substitution in one season is not shown by source.

## Documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Standing | [stage-1-standing.md](stage-1-standing.md) | Fully functional |
| 2 Shock | [stage-2-shock.md](stage-2-shock.md) | Fully functional |
| 3 Hold | [stage-3-hold.md](stage-3-hold.md) | Fully functional (credit-scoped) |
| 4 Substitution | [stage-4-substitution.md](stage-4-substitution.md) | Fully functional |
| 5 Expiry | [stage-5-expiry.md](stage-5-expiry.md) | Fully functional |
| - | [findings-and-fixes.md](findings-and-fixes.md) | No new findings reproduced |
| - | [verification.md](verification.md) | Symbols checked and limits |
