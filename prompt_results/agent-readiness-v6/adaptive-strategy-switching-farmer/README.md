# Adaptive strategy-switching farmer - v6 readiness audit

Prompt: `prompts/scenario-prompts/15-adaptive-strategy-switching-farmer.md`.

## Recorded setup

- Seed: `15`; ruleset `realism_v1`; opening `standard`; horizon 365 days / 1,460 ticks; livestock detail `individual`.
- Persona: crop base, then mid-season pivots (add enterprise, acquire capacity, exit/re-scope), keeping earlier domains alive.
- Runtime: **not re-probed** - no dispatcher run, no provider, no test suite.

Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.

## Overall verdict

- Technical support: **Partially functional**. Pivots are additive and the fixed system set is preserved, but the livestock exit is a blunt wipe that settles nothing (F15-02).
- Economic result: **Not established** - switch costs and a positive year are not measurable from source.

## Documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Plan and monitor | [stage-1-plan-monitor.md](stage-1-plan-monitor.md) | Fully functional |
| 2 Trigger detection | [stage-2-trigger-detection.md](stage-2-trigger-detection.md) | Fully functional |
| 3 Pivot A: add enterprise | [stage-3-pivot-add.md](stage-3-pivot-add.md) | Fully functional |
| 4 Pivot B: capacity | [stage-4-pivot-capacity.md](stage-4-pivot-capacity.md) | Fully functional |
| 5 Pivot C: exit/re-scope | [stage-5-pivot-exit.md](stage-5-pivot-exit.md) | Partially functional |
| 6 Carry-over | [stage-6-carry-over.md](stage-6-carry-over.md) | Fully functional |
| 7 Outcome and repeatability | [stage-7-outcome-repeatability.md](stage-7-outcome-repeatability.md) | Technically supported; economics not established |
| - | [findings-and-fixes.md](findings-and-fixes.md) | 1 Medium (F15-02 retained) |
| - | [verification.md](verification.md) | Symbols checked and limits |
