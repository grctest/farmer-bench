# Audit: weed-tool ladder and resistance (FarmBench individual-entity audit)

Prompt: `prompts/plan-prompt/weed-03-weed-resistance.md`.
Re-derived from current `src/` and `lat.md/` on 2026-12-29 (source-only; runtime not re-probed).

## Verdict

**Implemented and verified** — all eleven audit findings (WR-01..WR-11, 1 High, 3 Medium,
7 Low) are fixed in current source and covered by regression tests
(`tests/unit/entity-readiness/weeds-weed-resistance.test.ts`, 20 pass / 0 fail).

- Technical support: **clean** — the weed-tool ladder and same-mode resistance are wired end
  to end (state, dynamics, control, cost posting, observation, invariants) and every flagged
  dead end, unobservable store and price drift is closed. See the implementation status in
  `findings-and-fixes.md`.
- Economic result: **not runtime-probed** — no fixed-seed 365-day dispatcher run was
  authorized; the source arithmetic in stage 8 still stands and must use the weed-profile
  chemical cost, not the ladder fallback constant.

Original audit verdict (2026-12-29, before the fixes): partially functional, with 1 High and
3 Medium findings open and resolve at that time. That state is superseded by the implementation
status appended to `findings-and-fixes.md`.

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
