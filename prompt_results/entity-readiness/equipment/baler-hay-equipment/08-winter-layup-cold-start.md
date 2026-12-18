# Stage 8 — Winter lay-up and cold start

**Stage verdict: Fully functional** (prior BH-COLD-CAP resolved by an annual 6-night exposure cap; verified in current source).

## Trace

| Aspect | Current source | Evidence class |
|---|---|---|
| Public tool / action | `lay_up_machine` (machinery-logistics.ts, M/A/E) with `machineId`, `structureId`, `daysUntilFreeze`, `fuelLitres`; `draw_machine_from_layup` / `un_lay_up`; `refuel` (winter grade); `get_machinery_status`. | source-verified |
| Registration / availability | `lay_up_machine` closed schema with `NO_COVERED_STORAGE`/`SHED_FAILED`/`SHED_FULL`/`ALREADY_LAID_UP` codes; Night lay-up runs on freezing days. | source-verified |
| Handler | `machinery-logistics.ts#layUpToolEntry` (explicit shed checks + one 8,500¢ posting); `machinery-system.ts#applyMachineLayUp`, `#applyMachineColdExposure`. | source-verified |
| Engine mutation | `applyMachineLayUp` stamps `laidUp`, `layUpStructureId`, `layUpYearIndex`, `layUpThroughYearIndex = yearIndex + 1` (survives year rollover) and posts 8,500¢; `applyMachineColdExposure` charges `machineColdExposureLossPct(temperature, risk)` with decay `max(0.1, 1/(1+0.25·n))`, capped at `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6`, via `withRecomputedResale`. | source-verified |
| Scheduler / Night caller | `machinery-system.ts#createMachinerySystem` Night block (lines ~672–683) calls `applyMachineLayUp`, `applyMachineColdExposure`, `repossessExpiredLeases`; odometer runs every phase. | source-verified |
| Persisted state / invariants | `machine.laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`, `coldExposureCount`, `lastColdExposureDay`, `coldStartRiskPct`, `winterDiesel`; invariants bound condition/percent fields. | source-verified |
| Observation / alert | `get_machinery_status` publishes `coldStartRiskPct`, `coldExposureApplicable`, `setupHint` ("lay up before the freeze"); `observe-alerts.ts:1671–1675` raises a cold-start alert with `enablingTool: 'refuel'` and message "keep it in the shed or refuel with winter diesel"; `MACHINE_COLD_EXPOSURE` notice published once per night. | source-verified |
| Ledger / NAV | Lay-up posts `repairs` debit / `cash` credit 8,500¢ once per machine-year; exposure condition loss recomputes resale on the stable basis (no cash posting). | source-verified |

## Gate assessment

- **Exposed / Reachable** ✅ — freezing-season predicate (`isFreezingSeason`), lay-up codes and winter-diesel refuel all reachable; a covered, intact shed with free floor space is required (no phantom cover).
- **Executed** ✅ — `applyMachineLayUp` charges 8,500¢ and persists off-season state across the year boundary; cold start `coldStartFailureRisk(winterDiesel, freezing) = 0.25` for summer fuel in a freeze, 0 for winter fuel; exposure capped at 8%/night, decaying, max 6 nights/year.
- **Effective** ✅ — a laid-up machine takes zero exposure loss; an exposed baler (winterExposureEligible) loses real condition/resale; wet bales carried into winter still take their Night combustion/spoilage consequences (`forage.ts#advanceForageNight`, no freeze freeze-frame).
- **Observable / recoverable** ✅ — cold-start alert names `refuel`/`lay_up_machine`; `draw_machine_from_layup` returns a laid-up machine.
- **Settled / durable / repeatable** ✅ — lay-up once per machine-year (`layUpYearIndex` guard); exposure once per machine-night (`lastColdExposureDay`) and annual cap; state persists across rollover.

## Evidence matrix

| Mechanic | Value | Source |
|---|---|---|
| Lay-up cost / persistence | 8,500¢; `layUpThroughYearIndex = year+1` | `machinery-system.ts#MACHINE_LAY_UP_COST_CENTS = 8_500`, `:2521–2524` |
| Cold-start failure | 0.25 summer-in-freeze, 0 winter | `machinery.ts#coldStartFailureRisk`, `#COLD_START_UPSET_PCT` |
| Exposure per-night cap / decay | min(8, …), `1/(1+0.25n)`, floor 0.1 | `machinery.ts#machineColdExposureLossPct`; `machinery-system.ts:2644–2648` |
| Annual exposure cap | 6 nights | `machinery.ts#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6`; `machinery-system.ts:2643` |
| Explicit tool codes | NO_COVERED_STORAGE / SHED_FAILED / SHED_FULL | `machinery-logistics.ts:1571–1590` |

**Resolved since prior audit:** BH-COLD-CAP and COMMON-08 — verified as above; not re-reported as open.

Back to the [pack index](README.md).
