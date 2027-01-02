# 8. Winter lay-up and cold start

## Scope

Verify `lay_up_machine` posts 8,500 c, `applyMachineLayUp` runs at Night, cold-start failure risk 0.25 for summer fuel in a freeze, and the nightly cold-exposure condition loss.

## Evidence matrix

| Gate | Tool / action (schema) | Engine symbol | Predicate / branch | Persisted state | Observation / alert | Ledger / NAV | Evidence |
|---|---|---|---|---|---|---|---|
| Lay-up tool | `lay_up_machine` (explicit `inputSchema`: `machineId`, `structureId`, `daysUntilFreeze`, `fuelLitres`, `dry_run`) | `layUpToolEntry`, `MACHINE_LAY_UP_COST_CENTS` 8,500 | requires a covered intact machine shed with free floor space; `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `MACHINE_BUSY`, `INSUFFICIENT_FUNDS` (enabling `borrow_operating_line`), `ALREADY_LAID_UP`, `dry_run -> PREVIEW_ONLY` | `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`, `layUpStructureId`, `sprayerLayUp` | `MACHINE_LAID_UP` notice | single `post`: debit `repairs` / credit `cash` 8,500 | `source-verified` |
| Night lay-up | Night tick | `applyMachineLayUp` (exported, `machinery-system.ts`) | freezing season auto-lays idle machines only when a shed has room; explicit requests honoured outside the freeze | same stamps | `NO_COVERED_SHED` / `MACHINE_LAID_UP` | 8,500 c per machine | `source-verified` (F-03) |
| Cold start risk | dispatch | `coldStartFailureRisk`, `COLD_START_UPSET_PCT` 0.25 | freezing + not winter diesel -> 0.25; `machineCapabilityVerdict` refuses `COLD_START_REFUSED` with `enablingTool: refuel`; status publishes `coldStartRiskPct` | `coldStartRiskPct`, `winterDiesel` | `COLD_START_REFUSED` / `FUEL_GELLING_RISK` | — | `source-verified` |
| Cold exposure loss | Night tick | `machineColdExposureLossPct`, `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP` 120 | `severity = clamp((2 - t)/10, 0, 1)`; loss = `min(8, severity x (4 + 16 x risk))`; decays `x max(0.1, 1/(1+0.25 x count))`; capped at 120 charged nights per machine-year; laid-up machine excluded | `condition` via `withRecomputedResale`, `coldExposureCount`, `lastColdExposureYearIndex`, `lastColdExposureDay` | `MACHINE_COLD_EXPOSURE` notice | NAV follows recomputed resale | `source-verified` |
| Cover integrity | Night tick | `layUpCoverActive` | a failed or missing shed resumes cold soak | — | — | — | `source-verified` |

## Correction to the prior caveat (RT3-03)

The prompt notes claim "no annual cold-exposure cap". Current source ships `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 120` and a live `if (exposureCount >= MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP) return machine;` guard in `applyMachineColdExposure`. The cap is per machine-year, and the per-night loss decays with exposures. This is not an open finding (see F-08).

## Stage verdict

**Fully functional (source-verified, runtime-probed)** — lay-up, cold-start refusal, nightly cold exposure and the annual night cap (120) are persisted and costed.
