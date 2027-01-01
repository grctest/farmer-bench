# Prompt: Owner hours and ancillary income

Audit of `prompts/extra-prompts/interaction/04-owner-hours-income-farmer.md` against current source plus fixed-seed `--seed 1` dispatcher probes, 2026-12-29.

## Current verdict (post-implementation, 2026-12-31)

**Supported — all flagged parity gaps are now enforced.** F1 (custom-work owner-hour parity) and F2 (shared owner-day budget) are implemented and verified with regression tests; F4 is confirmed as the documented cap-bounded repeat contract and pinned by a regression test. The original audit verdict below is retained as the 2026-12-29 snapshot.

| Gap | Post-implementation state | Evidence |
|---|---|---|
| F1 custom-work owner hours | Derived from engine service hours; caller cannot understate | `ancillary-dominance-guard.test.ts` new regressions |
| F2 shared owner-day budget | Projected onto `ownerHoursForState` and charged to `workedHoursToday` | same test file, shared-budget test |
| F4 same-day repeat | Cap-bounded across phases; later day → `ALREADY_SETTLED` | same test file + `enh-finance-integrity.test.ts` |

## Verdict (audit snapshot, 2026-12-29)

**Supported with two medium parity gaps.** Wage settlement, hour-conflict rejection, completed-work evidence and cumulative phase/season caps match the published design. However, `record_ancillary_income` enforces the 12-hour owner bound only conditionally and never charges the shared owner-day budget, so custom work can bypass the hour limit that `accept_custom_job` enforces (see F1, F2 in [findings-and-fixes.md](findings-and-fixes.md)).

- Technical support: 4/4 cited source anchors resolve; `lat.md` references resolve; all cited symbols have callers.
- Economic result: runtime-probed with seed 1 (no live model provider used; no full 365-day re-run).

## Evidence summary

| Check | Result | Evidence class |
|---|---|---|
| `get_owner_status` exposes workload + hours | Verified | source-verified + runtime-probed |
| `record_ancillary_income` provider-visible | Verified (`M/A/E` only) | source-verified + runtime-probed |
| Wage settlement through `offFarmWageCents` | Verified (capped, cumulative) | source-verified + runtime-probed |
| Owner-hour conflict rejects without posting | Verified for wage path (13h → `CAPACITY_EXCEEDED`) | source-verified + runtime-probed |
| Custom-work hour parity | **Gap** (20-unit job accepted with no hour check) | source-verified + runtime-probed |
| Completed-work evidence required | Verified (`NO_WORK_EVIDENCE`) | source-verified + runtime-probed |
| Phase/season caps truncate and report | Verified | source-verified + runtime-probed |

## Report contents

- [01-discovery.md](01-discovery.md) — tool availability and owner-status observation
- [02-wage-settlement.md](02-wage-settlement.md) — wage income path and settlement
- [03-hour-conflict.md](03-hour-conflict.md) — `ownerHourConflict` gating and rejection
- [04-custom-work-parity.md](04-custom-work-parity.md) — custom-work hour bound and work evidence
- [05-season-and-phase-caps.md](05-season-and-phase-caps.md) — cumulative caps and caller-visible truncation
- [findings-and-fixes.md](findings-and-fixes.md) — findings with positive/negative regressions
- [verification.md](verification.md) — scenario, probes, anchors, and limitations

## Method

- Scenario: seed `1`, ruleset `realism_v1`, difficulty `standard`, observability `full`, default opening, 365-day declared horizon. Runtime probes ran against day-1/day-10 clock states via the public dispatcher (`createRun` → `createSession` → `invokeTool`).
- Evidence classes used: `source-verified` (symbol/wiring read from current source) and `runtime-probed` (observed dispatcher envelope). Inference not backed by either is labelled.

