# Stage 8: Winter lay-up and cold start

**Stage verdict: Fully functional.** Evidence class: **source-verified**. No runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `lay_up_machine`, `unlay_machine`, `draw_machine_from_layup` are provider-visible registry entries. |
| Reachable | PASS | Explicit non-destructive codes (`NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `INSUFFICIENT_FUNDS`) admit a correct call. |
| Executed | PASS | Handler posts one 8,500¢ ledger line and stamps `laidUp`; Night `applyMachineLayUp` runs for each unit. |
| Effective | PASS | Cold-exposure loss consumes persisted condition; laid-up units take none. |
| Observable and recoverable | PASS | `coldStartRiskPct`, `coldExposureApplicable`, `laidUp`, `layUpYearIndex` published. |
| Settled and durable | PASS | One annual charge; tool stamp prevents Night double-charge. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run. |

## Complete trace

- **Public tool/action and schema.** `lay_up_machine` (`src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry`, 1517–1744), accepts `machineId`/`machine_id`, `structureId`, `daysUntilFreeze`, `fuelLitres`, `dry_run`; `unlay_machine` (1754–1885), `draw_machine_from_layup` (1887+).
- **Registration/availability.** Single admitted entry in `TOOL_REGISTRY` via `providerVisibleTools`; explicit schema in the tool object (1526–1538), so `exportToolSchemas` publishes it.
- **Handler.** `lay_up_machine.invoke` (1539–1743): resolves machine (1541–1551), `ALREADY_LAID_UP` idempotency (1552–1561), covered-shed checks `NO_COVERED_STORAGE`/`SHED_FAILED`/`SHED_FULL` (1562–1597), catalog implementation check (1598–1610), cash check (1611–1620), busy check (1621–1628), `PREVIEW_ONLY` dry run (1629–1641), one `repairs/cash` 8,500¢ posting (1642–1658), stamps `laidUp`, `layUpRequested:false`, `layUpYearIndex`, `layUpThroughYearIndex` (1659–1680), notice `MACHINE_LAY_UP_NOTICE` (1689–1702).
- **Engine mutation.** `src/farmbench/engine/machinery.ts#coldStartFailureRisk` (1589–1595) = `COLD_START_UPSET_PCT = 0.25` (1585) for summer diesel in freeze, 0 for winter diesel/no freeze; `#machineColdExposureLossPct` (1615–1632) up to 8% per night, `#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` (1609); `#isFreezingSeason` (1520–1525). Feb–Apr axle limit `axleLimitLb(month)` applies to both trucks via `haulComplianceVerdict` (stage 2).
- **Scheduler/Night caller.** `src/farmbench/engine/machinery-system.ts#createMachinerySystem` (672–683): `runScheduledMaintenance`, `applyMachineLayUp` (2442–2565), `applyMachineColdExposure` (2572+), `repossessExpiredLeases`, etc. `applyMachineLayUp` posts 8,500¢ per unit at Night during freezing season and stamps through-year protection; tool-stamped units are skipped by `layUpProtectionActive` (2389–2396), so no double charge.
- **Persisted state/invariants.** `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex`, `layUpStructureId`, `coldExposureCount`, `lastColdExposureYearIndex/Day`, `coldStartRiskPct`, `winterDiesel` on each `MachineState`; invariants check machine→structure refs (invariants.ts 799–803).
- **Observation/alert.** Status publishes `coldStartRiskPct`, `coldExposureApplicable`, `freezing`, `freezingBasis`, `laidUp`, `layUpYearIndex`, `layUpDay` (727–777); `machineColdExposureComparator` (`machinery.ts`, 1660–1698) is an advisory-only notice (`settlementInput:false`).
- **Ledger/NAV settlement.** 8,500¢ `repairs/cash` line per lay-up; cold-exposure condition loss recomputes resale via `withRecomputedResale` (`machinery-system.ts` cold exposure block) and `machinery.ts#machineColdExposureLossPct`.
- **Exact source symbols.** `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine`, `#unlay_machine`, `#draw_machine_from_layup`; `src/farmbench/engine/machinery-system.ts#applyMachineLayUp`, `#MACHINE_LAY_UP_COST_CENTS` (2356), `#MACHINE_LAY_UP_NOTICE` (2359), `#applyMachineColdExposure`; `src/farmbench/engine/machinery.ts#coldStartFailureRisk`, `#COLD_START_UPSET_PCT`, `#machineColdExposureLossPct`, `#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`.

## Entity-specific checks

- Lay-up is per `machineId`; laying up the second truck leaves the first in service (handler maps only the matched index).
- A cold start with summer diesel in a freeze carries risk 0.25; yard refuel stamps winter grade only when *every* drawn lot is winter-grade (`machinery-logistics.ts`, 1045–1052), and pump refuel stamps the caller's chosen grade (840–841).
- `applyMachineLayUp` uses `automatic = true` at Night, charging 8,500¢ per machine in freezing season; the explicit tool and the Night pass cannot both charge the same machine-year because the tool sets `layUpThroughYearIndex = year+1`.

## Findings

- No stage-specific finding.

## Resolved since prior audit

- **COMMON-08** (lay-up a silent Night no-op) resolved: `lay_up_machine` returns `NO_COVERED_STORAGE`/`SHED_FAILED`/`SHED_FULL` codes and posts one 8,500¢ ledger line; Night `applyMachineLayUp` also posts per-unit.

Back to the [pack index](README.md).
