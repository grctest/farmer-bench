# Verification

## Mode

Source-only audit. No app, dispatcher probe, test suite, check chain or live
model provider was run. No seed-dependent value (terminal NAV, hash, pool draw)
was computed in this audit.

## Sources read

Design docs: simulation, finance, finance-night, machinery-labor, scoring,
validity, validity-evidence, runner-scripts, tools, runner-internals,
persistence, persistence-formats, architecture, design-decisions, invariants,
state-model, error-model, glossary, tool-domains, tool-catalog, README.

Source:
- `src/farmbench/runner/dispatcher-scripted.ts` (full)
- `src/farmbench/runner/play.ts` (session/persistence surface)
- `src/farmbench/tools/registry/clock.ts` (full)
- `src/farmbench/engine/tick.ts` (full)
- `src/farmbench/engine/systems.ts` (system names and assembly)
- `src/farmbench/engine/facade.ts` (`endPhase`, `snapshot`, `navSnapshot`)
- `src/farmbench/engine/finance-system.ts` (Night composer)
- `src/farmbench/engine/upkeep.ts` (categories, accrual, haircut, due window)
- `src/farmbench/engine/scoring.ts` (`bankruptcyReason`, `isBankrupt`,
  `scoreFarmRun`, forced haircuts)
- `src/farmbench/validity/baselines.ts` (committed no-op baseline)
- `src/farmbench/validity/capabilities.ts` (exported surface)
- `src/farmbench/runner/dispatcher.ts` (bankruptcy gate, end_day cascade,
  available tools)
- `src/farmbench/engine/observe.ts` (`crewHint`, opportunities fields)
- `src/farmbench/runner/lifecycle-drivers.ts` (no-op/null driver ids)
- `docs/reference/scripted-year-baseline.json` (header and attempt rows)

## What was verified vs not

| Claim | Status |
|---|---|
| 4 phases/day, 1,460 ticks/year, year rollover | Verified in source/docs |
| One canonical 16-slot system order, exact-set assertion | Verified in `tick.ts` |
| Clock advances before systems; `completedClock` context | Verified in `tick.ts:98-105` |
| Finance composer runs only at Night, fixed order, day-365 patronage order | Verified in `finance-system.ts` |
| Upkeep debt categories/accrual/haircut/due window | Verified in `upkeep.ts` |
| One bankruptcy authority read by dispatcher, facade, snapshot, scoring | Verified |
| Dual-basis scoring; bankruptcy forces forced basis | Verified in `scoring.ts` |
| Committed no-op seed-1 NAV 12,083,605c | Read from committed source constant |
| Terminal NAV/outcome for seed 1 today | Not re-probed |
| One-year no-op bankruptcy | Not re-probed; committed row shows `completed` |
| Persistence close for the no-op control | Not exercised (no store is opened) |

## Classification rules

- **Verified:** the code path exists exactly as described, read end to end.
- **Committed reference:** a number read from a checked-in constant or
  artifact, labelled with its origin and not treated as a fresh measurement.
- **Not re-probed:** anything requiring execution (RNG, NAV over a season).

Severity: any control path that could report a wrong terminal state, basis or
bankruptcy reason would be High; a missing persistence or clock coverage that
leaves a whole contract untested is Low because it weakens evidence rather than
changing behavior.
