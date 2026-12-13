# Four-phase-clock farmer audit

Narrow lens: a crop year advances exactly 1460 ticks in canonical system order, and that exact-tick clock is live, observable and correct through the public tool surface.

- Prompt: `prompts/extra-prompts/operations/01-four-phase-clock-farmer.md`
- Declared setup for the persona walk: seed `1`, ruleset `realism_v1`, standard diversified opening, one 365-day horizon.
- Runtime: **not re-probed** in this audit (source-only batch; no dispatcher probe was executed). Every statement below is source-verified or explicitly marked as unverified.
- Design docs read: `lat.md/core-primitives.md#Calendar`, `lat.md/simulation.md#Phase clock`, `lat.md/simulation.md#Tick ordering`, `lat.md/simulation.md#Sleep and multi-day advance`, `lat.md/architecture.md#Rulesets and comparability`, `README.md`.

## Overall verdict: **Functional with boundary gaps**

The clock is real and wired: one `end_phase` runs exactly one `runTick`, the four phases are fixed, the tick counter is checked against day/phase on every validated state, and multi-day sleep walks the normal phase cascade instead of jumping. The suspected seam ("multi-day sleep may skip a phase commit") is **not present** in current source: `advanceSleepDays` calls `advanceInteractivePhase` per phase and each phase is committed through `commitSessionPhase`.

The gaps are at the attempt boundary and in orientation detail:

- Multi-day sleep can step one full day past the attempt horizon (`FB-01-01`, Medium).
- `PHASE_WINDOWS` hour windows are advisory labels, not the tick cadence, and no caller enforces them at a transition (`FB-01-02`, Low).
- `wake_in_days=1` is accepted and echoed as a sleep but degrades to a single-phase advance (`FB-01-03`, Low).
- Observation `systems` is a state-derived guess, not the live session set (`FB-01-04`, Low).
- No explicit crop-year progress readout (`FB-01-05`, Low).
- Night gate advertises mutations and rejects `dry_run` previews contrary to the doc (`FB-01-06`, Low).
- Year-boundary snapshot condition is off by one (`FB-01-07`, Low).

### Technical result

- `TICKS_PER_CROP_YEAR` = 1460 derives from the same constants the clock steps by: **verified**.
- Phase windows / round budgets enforced on the dispatcher path: **verified for rounds; hours are not enforced**.
- `CANONICAL_SYSTEM_ORDER` is the order authority (validated via `SYSTEM_INDEX`, not iterated directly): **verified**.
- Multi-day sleep commits every intervening phase: **verified**.
- Two `--seed 1` years produce identical traces: **determinism by source inspection; trace equality not re-probed**.

### Economic result

Not a profitability audit. The only economic-adjacent defect is the horizon overshoot, which corrupts simulated-day evidence (and `stewardship.horizonDays`) rather than cash.

## Stage index

1. [Orientation](stage-1-orientation.md)
2. [Tick base](stage-2-tick-base.md)
3. [Phase windows](stage-3-phase-windows.md)
4. [Canonical order](stage-4-canonical-order.md)
5. [Phase commit](stage-5-phase-commit.md)
6. [Multi-day sleep](stage-6-multi-day-sleep.md)
7. [Comparability](stage-7-comparability.md)
8. [Evidence and settlement](stage-8-evidence-settlement.md)

Findings: [findings-and-fixes.md](findings-and-fixes.md) · Verification: [verification.md](verification.md)

Finding counts: Critical 0 · High 0 · Medium 1 · Low 6.
