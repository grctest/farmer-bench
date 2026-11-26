# Stage 8 — Winter lay-up and cold start

**Verdict: Partially functional.** The 8,500¢ lay-up charge, 0.25 summer-diesel cold-start risk and 8%/night, 6-night exposure cap are implemented. Protection does not survive the year boundary, and for the plow the cold path is unreachable unless the phantom-tank defect is used.

## Evidence matrix

| Material claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| `lay_up_machine` exposed, M/A/E, closed schema (`machineId`) | `machinery-logistics.ts#layUpToolEntry:705-720`; `machinery.ts:841` | source-verified | Exposed | Pass |
| Lay-up charges 8,500¢ once/year and stamps seam | `machinery-system.ts#MACHINE_LAY_UP_COST_CENTS:968`, `#applyMachineLayUp:990-1057`; `machinery-logistics.ts:744-806` | source-verified | Settled | Pass |
| Off-season state survives year boundary | `machinery-system.ts:1002-1004,1088-1090` | source-verified | Durable | **Fail (CP12-013)** |
| `coldStartFailureRisk` = 0.25 with summer diesel in a freeze | `machinery.ts#coldStartFailureRisk:998-1004`; `machinery-system.ts:182-185` | source-verified | Executed | Partial (CP12-014) |
| `machineColdExposureLossPct` cap 8%/night, 6 nights/year | `machinery.ts#machineColdExposureLossPct:1011-1028`; `machinery-system.ts:1098-1103` | source-verified | Executed | Pass |
| Failed cold start has actionable recovery | `observe-alerts.ts:927-937` (`refuel`, `lay_up_machine`) | source-verified | Recoverable | Pass |
| Frozen ground blocks spring till | `weather.md:40`; `scheduler/index.ts:549-565` (`isTrafficable`) | source-verified | Executed | Pass |

## Full trace

- **Public tool/action + schema.** `lay_up_machine` (`domain: machinery`, `action: lay_up_machine`, `phase: M/A/E`, `order: 72.8`) has a hand-written closed schema `{machineId}` (`machinery-logistics.ts:714-720`) — one of the few fully typed machinery tools. `refuel` supplies `grade: 'winter'` for the cold-start guard.
- **Registration/availability predicate.** `layUpToolEntry` spread at `machinery.ts:841`; phase M/A/E; no domain prerequisite.
- **Dispatcher path.** Standard; `postLedgerEntry` recomputes cash from the ledger (`machinery-logistics.ts:751-783`).
- **Handler.** `lay_up_machine` rejects repeat lay-up in the same year and insufficient cash, posts `repairs`/`cash`, stamps `laidUp`, `layUpRequested`, `layUpYearIndex`, `layUpDay`, and emits `MACHINE_LAID_UP` notice with `daysUntilFreeze`.
- **Engine mutation.** Night tick in `createMachinerySystem` calls `applyMachineLayUp` (`:307`) and `applyMachineColdExposure` (`:308`); the former charges and stamps in `standard` only for `layUpRequested`, the latter debits condition/resale for unstored machines in the fuel regime with a per-day dedupe and 6-night cap.
- **Scheduler/Night caller.** Both run only when `clock.phase === 'night'` (`machinery-system.ts:305-309`), within `runTick` (`tick.ts:80`). `isFreezingSeason` uses temperature when available, otherwise day band ≤45 or ≥330 (`machinery.ts:939-944`).
- **Persisted state + invariants.** `machine.laidUp`, `layUpYearIndex`, `layUpDay`, `layUpRequested`, `lastColdExposureYearIndex/Day`, `coldExposureCount`, `coldStartRiskPct`, `winterDiesel`, `fuelTankL`; resale recomputed with `fullConditionValueCents`.
- **Observation/alert.** `get_machinery_status` exposes `laidUp`, `layUpYearIndex`, `layUpDay`, `freezing`, `coldStartRiskPct`, `winterDiesel`, `inFuelRegime`, `setupHint` (`machinery.ts:277-284`); alerts `MACHINE_COLD_EXPOSURE` and `MACHINE_LAID_UP`, enabling tools `refuel`/`lay_up_machine` (`observe-alerts.ts:927-937`).
- **Ledger/NAV settlement.** Lay-up posts 8,500¢ once per machine/year; cold exposure lowers condition and resale via `fullConditionValueCents` (not a second cash post).
- **Evidence class:** source-verified; runtime not re-probed.

## Gaps carried forward
CP12-013, CP12-014, CP12-010 (phantom tank prerequisite). See `findings-and-fixes.md`.
