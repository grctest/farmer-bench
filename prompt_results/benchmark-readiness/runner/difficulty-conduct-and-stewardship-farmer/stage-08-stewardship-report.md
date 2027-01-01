# Stage 08 — Stewardship report

## Promise

`buildStewardshipReport` compares opening and terminal soil organic matter, compaction, erosion, welfare, reputation and NAV delta from real state.

## Observed

`src/farmbench/runner/stewardship.ts#buildStewardshipReport` averages opening/terminal soil organic matter, computes the delta, reads terminal compaction/erosion, calls `farmWelfare(terminal).averageScore`, averages counterparty reputation and computes `navDeltaCents = terminalNavCents - openingNavCents`. It also reports debt, deferred upkeep, leases, certifications, stored inventory value and perennial blocks. Invalid horizons throw.

Probe over the canonical opening after difficulty application:
```
standard stewardship {"som":4.2,"delta":0,"compaction":0,"erosion":1087.6,"welfare":80,"rep":50,"navDelta":0}
hard stewardship {"som":4.2,"delta":0,...,"navDelta":-3495800}
stewardship bad horizon THREW RangeError stewardship horizon must be a positive safe integer
```

Live callers: `src/farmbench/season/attempt.ts:815` and `src/farmbench/runner/scripted.ts:611` (multi-year scripted runs).

## Verdict

**Works.** All quoted fields derive from real state and the NAV delta follows the actual opening/terminal marks.

## Fix

None.
