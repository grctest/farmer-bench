# The phase-wake farmer

Audit report for `prompts/extra-prompts/observability/07-phase-wake-farmer.md`, re-derived from the current tree on 2026-12-29. Evidence classes are marked per claim: `source-verified` (resolved symbol and live-caller chain) and `runtime-probed` (fixed-seed `--seed 1` dispatcher run). Probe scripts were kept outside this folder (under `/tmp/pw_probes/`) and their full outputs are reproduced in [verification.md](verification.md).

## Verdict

**Pass — the multi-day sleep / critical-wake loop is live, reachable and correct, and all seven audit findings are implemented and verified (updated 2026-12-31).**

- Wake correctness (`criticalWakeAlerts` → `criticalAlertIds` → `shouldWakeEarlyForAlerts` → `advanceSleepDays`) is wired end-to-end through `end_phase` and verified on seed 1: a real `manage_livestock` treatment raises `WITHDRAWAL_ACTIVE`, a `wake_in_days: 7` critical sleep wakes with `simulatedDays: 0`, and `interrupt: 'none'` sleeps the full requested days. Warn-level zone/pen alerts never wake.
- The quiet-day surface is now coherent: `quietDayHint` blocks on `critical`/`high` observation alerts as well as zone/pen warnings; the hint is published on `Observation.quietDayHint`; `sleep.quietDay` and the post-sleep `quiet_day_hint` are computed from the post-sleep state; `wake_in_days: 1` simulates a real day; the camelCase `wakeInDays` alias shares the horizon clamp; the tool description matches the 10/10/10/0 phase budgets; and the generated schema constrains `wake_in_days` (integer 1–30) and `interrupt` (enum). See [findings-and-fixes.md](findings-and-fixes.md#implementation-status).

### Original audit verdict (2026-12-29, findings since fixed)

**Pass with findings — the multi-day sleep / critical-wake loop is live, reachable and correct; the quiet-day hint is live but partial and not surfaced on the morning observation.**

- Gaps concentrated in the quiet-day surface and contract edges, not in the wake gate: `quietDayHint` ignored non-zone alerts (seed 1 day 1 reported quiet while a `high` feed-reserve alert was in the observation), it was not part of `buildObservation`, `sleep.quietDay` was computed from the pre-sleep state, and `wake_in_days: 1` returned a sleep advisory without simulating a day.

## Stages

- [01 — Tool exposure](01-tool-exposure.md)
- [02 — Critical ids](02-critical-ids.md)
- [03 — Zone wake alerts](03-zone-wake-alerts.md)
- [04 — Wake decision](04-wake-decision.md)
- [05 — Interrupt modes](05-interrupt-modes.md)
- [06 — Quiet hint](06-quiet-hint.md)
- [07 — Action](07-action.md)
- [08 — Evidence and settlement](08-evidence-and-settlement.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## System contracts relied on

- [lat.md/runner-internals.md#Phase control and reflection](../../../../lat.md/runner-internals.md)
- [lat.md/simulation.md#Sleep and multi-day advance](../../../../lat.md/simulation.md)
- [lat.md/engine-support.md#Zones and spatial readers](../../../../lat.md/engine-support.md)

## Method

- Docs read first: `README.md` plus the non-test `lat.md/` docs (no `plans/`, `deferred/`, `tests/` or `.cache/`).
- Fixed-seed probes used `createRun({ seed: '1' })` + `createSession` + `invokeTool` from the public dispatcher surface; no model provider was called.
- A full 365-day live dispatcher year was **not** run: the observed seed-1 rate is roughly 8–10 s per simulated day, so a year is ≈ 1 hour. Short fixed-seed probes plus the committed scripted-year reference (`docs/reference/scripted-year-baseline.json`) are used for year-scale claims; the limitation is recorded in [verification.md](verification.md).
