# Stage 6 — Coverage (v4)

## Intended behavior

`prompts/48` §3.6 requires programme coverage scoring to affect disease introduction and sale gates.

## Current state

**Works (read).** `healthProgrammeCoverage` (`src/farmbench/engine/herd-health-programme.ts:299-309`) counts completed, non-overdue tasks and is exposed by `get_herd_health_status` (`src/farmbench/tools/registry/herd-health.ts:110`). FEC results now reach the drench decision (PHH-7 FIXED; `registry/herd-work.ts:52-70`).

**Broken/missing — PHH-5/PHH-6 still-open.** Coverage is read only by the status tool; `advanceHerdDisease` uses raw `herd.vaccinations.length * 0.25` (`src/farmbench/engine/livestock-disease.ts:56-57`) and sale gates use treatments/quarantine, not coverage. Probe: `coveragePct` was 100 after a single task and the second same-day diagnostic still succeeded, so coverage can be maxed on day 1. No programme task stamps the care ledger (PHH-11), so neglect/welfare are unaffected.

## Fix

Feed coverage into the Night disease multiplier and a bounded welfare/NAV adjustment; enforce intervals (PHH-6); stamp care duties (PHH-11).

## Verdict

Coverage is a real number with no consequences — the central prevention signal is cosmetic.
