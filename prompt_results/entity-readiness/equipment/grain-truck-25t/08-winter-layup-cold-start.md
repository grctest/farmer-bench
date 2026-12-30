# 8. Winter lay-up and cold start

## Scope

`lay_up_machine` posts `MACHINE_LAY_UP_COST_CENTS = 8500`; `applyMachineLayUp` runs at Night;
cold start with summer diesel carries `coldStartFailureRisk = 0.25`;
`machineColdExposureLossPct` up to 8%/night for at most 6 exposures/year; Feb–Apr axle frost
enforced in cold months.

## Evidence matrix

| Stage gate | Public tool / symbol | Exact source | Handler | State mutation | Observation / ledger | Evidence |
|---|---|---|---|---|---|---|
| Lay-up tool | `lay_up_machine` (`machinery-logistics.ts:1529`) | `machineId`, optional `structureId`, `dry_run` | `layUpToolEntry` | `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`, `layUpStructureId`, `layUpDay` | `repairs` debit / `cash` credit 8,500¢ | source-verified |
| Lay-up refusals | `lay_up_machine` | covered shed + free floor (`SHED_SQ_FT_PER_IMPLEMENT`); `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `MACHINE_BUSY` | handler | none (non-destructive) | codes returned | source-verified |
| Night pass | `machinery-system.ts#applyMachineLayUp` | runs only when `clock.phase === 'night'`; auto in freezing season | `createMachinerySystem` | posts 8,500¢ once per machine-year | `MACHINE_LAID_UP` notice | source-verified |
| Cold start | `machinery.ts#coldStartFailureRisk` | `COLD_START_UPSET_PCT = 0.25` summer diesel in a freeze, 0 with winter diesel | `machineCapabilityVerdict` | refusal → `COLD_START_REFUSED` | `enablingTool: refuel` | source-verified |
| Cold exposure | `machinery.ts#machineColdExposureLossPct` | `min(8, severity × (4 + risk×16))` | `applyMachineColdExposure` (Night) | condition loss via `withRecomputedResale`; `coldExposureCount`; `coldStartRiskPct` | `MACHINE_COLD_EXPOSURE` notice | source-verified |
| Exposure cap | `machineColdExposureLossPct` / `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` | 6 exposures/machine-year | Night | counter increments | — | source-verified |
| Spring frost axle | `calibrated-livestock.ts#axleLimitLb` | months 2,3,4 → 15,000 lb | `haulLoadGate`/activation | — | `SPRING_FROST_AXLE_LIMIT` (reachable) | source-verified |

## Trace

- `lay_up_machine` validates the machine, requires a covered shed with floor space and intact
  condition, checks cash ≥ 8,500 and no active/reserved work order, then posts one
  `repairs`/`cash` ledger line and stamps the year-scoped protection. A repeated call in the
  same crop year returns `ALREADY_LAID_UP`. `dry_run` previews.
- At Night, `applyMachineLayUp` lays up idle un-serviceable machines in the freezing season
  (day ≤ 45 or ≥ 330) or on an explicit request, and `applyMachineColdExposure` charges
  un-stored machines once per machine-day, up to 6 times/year, using `coldStartFailureRisk`
  and `machineColdExposureLossPct`, with the persisted `coldExposureCount` and
  `coldStartRiskPct`. `layUpCoverActive` re-checks the shed still exists and is above the
  failure threshold.
- `coldStartFailureRisk(true, freezing)` returns 0.25; `machineCapabilityVerdict` refuses a
  summer-diesel machine on a freezing day with `COLD_START_REFUSED` (`enablingTool: refuel`).
- `axleLimitLb` returns 15,000 lb in Feb–Apr and is enforced at haul load/activation.

## Status

- Evidence: `source-verified`; runtime not probed.
- Outcome: **Fully functional** for lay-up, cold start, cold exposure and spring axle frost
  (source). The CDL portion of the cold-season compliance check is unreachable (F-GT-04).
- Findings: F-GT-04 (CDL gate unreachable).

