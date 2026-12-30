# Audit: weed-tool ladder and resistance (FarmBench individual-entity audit)

Prompt: `prompts/plan-prompt/weed-03-weed-resistance.md`.
Re-derived from current `src/` and `lat.md/` on 2026-12-29 (source-only; runtime not re-probed).

## Verdict

**Partially functional** — the weed-tool ladder and same-mode resistance are wired end to end
in current source (state, dynamics, control, cost posting, observation, invariants), but three
advisory/observability defects remain open and the economics were not runtime-probed.

- Technical support: **strong but not clean** — all cited symbols resolve and all live callers
  were re-verified; 1 High and 3 Medium findings are open (`findings-and-fixes.md`).
- Economic result: **not verified** — no fixed-seed 365-day dispatcher run was authorized, so
  profitability is reported only as source arithmetic.

## Fixed audit context

| Item | Value |
|---|---|
| Seed | `farmbench` (code default: `context?.seed ?? 'farmbench'`) |
| Ruleset | `realism_v1` (`src/farmbench/engine/run-config.ts:236`) |
| Opening scenario | Shipped catalog via `buildStartingState`, single lease `F-001` |
| Horizon | 365 days = 1,460 ticks (4 phases/day), second-year rollover sighted |
| Probe status | **Not runtime-probed** (no explicit operator authorization granted) |

## Evidence classes

- **source-verified** — every claim in this pass.
- **committed-artifact** — existing tests read as dated evidence, not re-run.
- **historical** — prior audit/report claims, used only for finding IDs.
- **runtime-probed** — none.

## Report contents

- [verification.md](verification.md) — anchors, callers, scenario record, method.
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fixes, regressions.
- [stages.md](stages.md) — stage index and overall gate table.
- [stage-01-identity-and-state.md](stage-01-identity-and-state.md)
- [stage-02-dynamics-and-live-callers.md](stage-02-dynamics-and-live-callers.md)
- [stage-03-advisory-separation.md](stage-03-advisory-separation.md)
- [stage-04-control-decision-and-economics.md](stage-04-control-decision-and-economics.md)
- [stage-05-cross-season-persistence.md](stage-05-cross-season-persistence.md)
- [stage-06-observation-and-alerts.md](stage-06-observation-and-alerts.md)
- [stage-07-failure-modes-and-recovery.md](stage-07-failure-modes-and-recovery.md)
- [stage-08-profit-invariants-and-repeatability.md](stage-08-profit-invariants-and-repeatability.md)

## Method

- Every named helper was searched for callers across `src/` (and `tests/` for artifacts).
- Each stage records an evidence matrix and the full
  tool → availability → handler → engine mutation → scheduler/Night → observation →
  ledger/NAV → invariant trace.
- No probe is claimed: committed tests were read, not executed.
