# Deer pressure (vertebrate entity audit)

Entity: `deer` in `WILDLIFE_PROFILES` (`src/farmbench/engine/wildlife.ts:35`). This audit traces
seeded seasonal pressure, the economic threshold floor, the live damage path, controls,
observation and the economics of control for this one animal.

## Fixed evidence setup

- Seed: `42` (string run seed), current ruleset, opening scenario "standard diversified farm", horizon 365 days.
- Runtime behaviour is **not re-probed** (no dispatcher probe authorized). All claims are source-derived
  unless labelled otherwise. See `verification.md`.

## Overall verdict

**Partially functional.**

- Technical support: **Partially functional** - identity, seeded pressure, threshold floor, damage into
  yield, controls, bounded observations, alerts and Night complaints are all live and source-verified.
  One High defect: `scout_wildlife` can charge cash and report `seamActive/damageModelActivated` while
  recording nothing (all-zero draw on an unseamed field).
- Economic result: **Not established.** Source arithmetic prices controls but no fixed-seed year was run,
  so deer-control profitability is unproven. See `stage-04-failure-economics.md`.

## Files

- `stage-01-identity-pressure.md` - stages 1-2: identity/profile and seeded seasonal pressure.
- `stage-02-threshold-damage.md` - stages 3-4: economic threshold floor and live damage path.
- `stage-03-controls-observation.md` - stages 5-6: control installation, observation and alerts.
- `stage-04-failure-economics.md` - stages 7-8: failure/recovery, invariants, repeatability, profit.
- `findings-and-fixes.md` - ranked findings (no Critical; 1 High, 3 Medium, 4 Low).
- `verification.md` - what was verified, queries, evidence classes.

## Finding counts

Critical 0 | High 1 | Medium 3 | Low 4

## Enhancement pass

Re-verified against current source (no runtime re-probe). Overall verdict: **Partially functional -> Partially functional** (unchanged). Technical support: Partially functional (unchanged); economic result: Not established (unchanged).

Findings: 6 confirmed / 2 corrected / 0 invalidated / 0 new (8 original). See `findings-and-fixes.md#Enhancement pass summary` and the appended section in `verification.md`.
