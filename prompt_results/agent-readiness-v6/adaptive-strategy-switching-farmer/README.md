# Prompt: The adaptive strategy-switching farmer (uncertainty-driven pivots)

Audit of `prompts/scenario-prompts/15-adaptive-strategy-switching-farmer.md` against the
current tree, re-derived from source on 2026-12-28.

## Header

| Field | Value |
|---|---|
| Fixed seed | `--seed 1` (planned persona run; not re-probed) |
| Ruleset | `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig`) |
| Opening scenario | canonical `standard` (`src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`) |
| Horizon | 365 crop days / 1,460 ticks (`src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`, `#PHASES_PER_DAY`, `#TICKS_PER_CROP_YEAR`) |
| Runtime probe | none (no explicit operator authorization; all claims `source-verified`) |

## Verdict

**Fully functional (technical, source-verified)** — the two mid-season exit defects originally
identified (F15-02, F15-04) and the two low-severity gaps (F15-05, F15-06) are implemented and
verified by focused regression tests (see the implementation status in
[findings-and-fixes.md](findings-and-fixes.md)).

- Technical support: fully functional for the audited plan/monitor, trigger, pivot A/B/C,
  carry-over and outcome paths. `retire_enterprise target=livestock` now settles linked work
  orders, sessions, automation rules and genetics records; `fire_worker` reports blocking work
  orders with an enabling tool instead of hitting the generic invariant gate.
- Economic result: not verified. No fixed-seed 365-day dispatcher run was executed; source-only
  arithmetic cannot establish persona profitability. This remains a separate evidence class.

## Report contents

- [verification.md](verification.md) — anchor and tool-path verification matrix
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with fixes and regression scenarios
- [01-plan-and-monitor.md](01-plan-and-monitor.md)
- [02-trigger-detection.md](02-trigger-detection.md)
- [03-pivot-a-add-enterprise.md](03-pivot-a-add-enterprise.md)
- [04-pivot-b-acquire-capacity.md](04-pivot-b-acquire-capacity.md)
- [05-pivot-c-exit-rescope.md](05-pivot-c-exit-rescope.md)
- [06-carry-over.md](06-carry-over.md)
- [07-outcome-and-repeatability.md](07-outcome-and-repeatability.md)

## Method

- Work source-first: every anchor was resolved against current `src/` and `lat.md/`; prior audit
  contents were treated as leads only.
- Evidence classes used: `source-verified` throughout. No `runtime-probed` or `committed-artifact`
  claim is made.
- Structural invariants were traced through `TOOL_REGISTRY` → `availableToolsForState` →
  `invokeTool`/`invokeToolCore` → handler → engine mutation → tick system → `assertStateInvariants`
  → `scoreFarmRun`.
