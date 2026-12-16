# Aquaculture fish-pond farmer - v6 readiness audit

Prompt: `prompts/scenario-prompts/14-aquaculture-fish-pond-farmer.md`.

## Recorded setup

- Seed: `14`; ruleset `realism_v1`; opening `standard`; horizon 365 days / 1,460 ticks; livestock detail `individual`.
- Persona: one bounded pond cycle (build, stock, care, harvest, sell) with no other enterprise.
- Runtime: **not re-probed** - no dispatcher run, no provider, no test suite.

Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.

## Overall verdict

- Technical support: **Partially functional**. The pond tool family, Night advance, harvest work order and sale are registered and wired; `sell_fish` still ignores a caller lot id (F14-04) and a dead lot blocks all healthy sales while naming a non-remediating tool.
- Economic result: **Not established** - the fish price is provisional (catalog-backed at 500c/lb), so viability is a design estimate, not measured.

## Documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 Build | [stage-2-build.md](stage-2-build.md) | Fully functional |
| 3 Stocking and care | [stage-3-stocking-care.md](stage-3-stocking-care.md) | Fully functional |
| 4 Growth window | [stage-4-growth-window.md](stage-4-growth-window.md) | Fully functional |
| 5 Harvest | [stage-5-harvest.md](stage-5-harvest.md) | Fully functional |
| 6 Sale | [stage-6-sale.md](stage-6-sale.md) | Partially functional |
| 7 Profit and repeatability | [stage-7-profit-repeatability.md](stage-7-profit-repeatability.md) | Technically supported; economics provisional |
| - | [findings-and-fixes.md](findings-and-fixes.md) | 1 Medium (F14-04), 1 Medium (new), 1 Low |
| - | [verification.md](verification.md) | Symbols checked and limits |
