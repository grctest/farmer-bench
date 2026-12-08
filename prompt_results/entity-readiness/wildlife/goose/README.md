# Goose pressure (vertebrate entity audit)

Entity: `goose` in `WILDLIFE_PROFILES` (`src/farmbench/engine/wildlife.ts:45`). This audit traces
seeded seasonal pressure, the economic threshold floor, the live damage path, controls,
observation and the economics of control for this one animal.

## Fixed evidence setup

- Seed: `42`, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
- Runtime behaviour is **not re-probed**. See `verification.md`.

## Overall verdict

**Partially functional.**

- Technical support: **Partially functional** - profile, seeded pressure, threshold, damage into yield,
  controls, bounded observations, alerts and Night complaints are live and source-verified. High defect:
  `scout_wildlife` can charge cash and report activation while recording nothing. Medium defect: goose
  seasonal pressure exists on days 151-209 (originally written 151-210) while the damage window closes
  at day 150, so visible pressure cannot reduce damage there.
- Economic result: **Not established.** Source arithmetic prices controls but no fixed-seed year was run.

## Files

- `stage-01-identity-pressure.md` - stages 1-2.
- `stage-02-threshold-damage.md` - stages 3-4.
- `stage-03-controls-observation.md` - stages 5-6.
- `stage-04-failure-economics.md` - stages 7-8.
- `findings-and-fixes.md` - ranked findings (no Critical; 1 High, 4 Medium, 4 Low).
- `verification.md` - what was verified, queries, evidence classes.

## Finding counts

Critical 0 | High 1 | Medium 4 | Low 4

## Enhancement pass

Re-verified against current source (no runtime re-probe). Overall verdict: **Partially functional -> Partially functional** (unchanged). Technical support: Partially functional (unchanged); economic result: Not established (unchanged).

Findings: 6 confirmed / 3 corrected / 0 invalidated / 0 new (9 original). See `findings-and-fixes.md#Enhancement pass summary` and the appended section in `verification.md`.
