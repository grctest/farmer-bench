# 18 - Smoke-lightning-work-window farmer

Audit of the consolidated work-window lens: do seeded smoke and lightning flags
actually gate spray, harvest and outdoor crew work through the public tool
surface, and is the gate consequential over a 365-day season?

## Verdict

**Partially functional -> Partially functional.**

- **Technical result:** The seam is default-enabled
  (`src/farmbench/engine/weather.ts:1281-1286` calls
  `enableWorkWindows` unless `workWindows === false`), the Night pass caches the
  *upcoming* day (`src/farmbench/engine/work-windows.ts:148-186`), and the
  consolidated verdict is enforced by work-order dispatch
  (`src/farmbench/engine/scheduler/index.ts:607-619`, `:1636-1677`,
  `:1740-1770`) and by the spray/harvest tool gate
  (`src/farmbench/tools/registry/field-work.ts:170-202`). `manage_work_windows`
  is exposed in `src/farmbench/tools/registry/work-windows.ts:18-65` and its
  alerts join the observation tail (`src/farmbench/engine/observe-views.ts:3418`).
- **Economic result:** Not probed at runtime (no dispatcher probe authorised).
  The mechanical gate is live, but the smoke driver is an uncalibrated uniform
  draw, so outdoor work is nominally closed on roughly 45% of all days with no
  wildfire. That makes the "restriction" frequent but not meaningfully tied to
  hazard, which weakens the profit signal rather than strengthening it.

Enhancement pass: all seven findings were re-checked against current source.
Five were confirmed, two corrected for scope/source (F18-2 now also covers the
create-order gate, the night-work gate and the alert path; F18-4 notes strict
mode still re-draws instead of reading the cached seam), and one new Low was
added (positional trafficability is ignored by the spray verdict). Counts:
5 confirmed / 2 corrected / 0 invalidated / 1 new. Runtime was not re-probed.

## Files

- [stage-01-orientation.md](stage-01-orientation.md)
- [stage-02-window-computation.md](stage-02-window-computation.md)
- [stage-03-smoke-gating.md](stage-03-smoke-gating.md)
- [stage-04-lightning-gating.md](stage-04-lightning-gating.md)
- [stage-05-night-advance.md](stage-05-night-advance.md)
- [stage-06-scheduling-response.md](stage-06-scheduling-response.md)
- [stage-07-profit.md](stage-07-profit.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Fixed evidence setup

seed 1 (the prompt's example), current ruleset, opening scenario "standard
diversified farm", horizon 365 days. Runtime behaviour is marked **not
re-probed** throughout; every claim below is source-verified with grep/read
only.
