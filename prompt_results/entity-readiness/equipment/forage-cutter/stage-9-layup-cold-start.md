# Stage 9 — Winter lay-up and cold start

Verdict: **Partially functional**. Lay-up charges 8,500¢ and stamps persisted state, cold exposure caps at 8%/night and 6 nights/year, and the summer-diesel 0.25 penalty is live. But the laid-up flag never gates hitching and has no non-destructive un-lay transition, and an unrefuelled cutter escapes cold damage entirely (FC-04, FC-11).

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `lay_up_machine` (`machinery-logistics.ts:705-809`), `refuel` with `grade:'winter'` |
| Reachable | Pass | Requires an existing machine and 8,500¢ cash; `ALREADY_LAID_UP` and `INSUFFICIENT_FUNDS` guards |
| Executed | Pass | Tool posts ledger and stamps `laidUp/layUpYearIndex/layUpDay/layUpRequested`; Night pass repeats in realism_v1 |
| Effective | Partial | Suppresses cold-soak loss only for machines in the fuel regime; does not block work binding |
| Observable + recoverable | Fail | No `unlay_machine` tool or code path clears `laidUp`; cold-start retry exists through `refuel(grade:'winter')` |
| Settled + durable | Pass | Single 8,500¢ `repairs`/`cash` posting per machine-year |
| Repeatable + economical | Partial | Next year cannot re-lay via the tool? It can (year-scoped guard), but the cutter remains permanently flagged laid-up in status |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| 8,500¢ lay-up charge | `machinery-system.ts:968,1012-1029`, `machinery-logistics.ts:744-767` | `repairs` debit / `cash` credit; `MACHINE_LAY_UP_COST_CENTS` | source-verified |
| Stored state | `machinery-logistics.ts:768-775`, `machinery-system.ts:1030-1041` | `laidUp:true`, `layUpYearIndex`, `layUpDay`, `layUpRequested:true` | source-verified |
| Night caller | `machinery-system.ts:305-309,990-1057` | Night `applyMachineLayUp`; standard only when `layUpRequested`, realism_v1 automatic in freeze | source-verified |
| 8%/night and 6 nights/year cap | `machinery.ts:1011-1028`, `machinery-system.ts:1098-1103` | `min(8, severity×(4+risk×16))`; `exposureCount>=6 → 0` | source-verified |
| 0.25 summer-diesel penalty | `machinery.ts:998-1004` | freezing && !winterDiesel → 0.25; `FUEL_GELLING_RISK` notice at `machinery-system.ts:867-917` | source-verified |
| Laid-up never cleared / not a binding gate | grep: no `laidUp: false` in `src/`; `machine-capability.ts:74-105` | status reports `laidUp` forever; scheduler/capability ignores it | source-verified |
| Cold exposure requires fuel regime | `machinery-system.ts:1087` | `if (machine.fuelTankL === undefined) return machine` | source-verified |
| Cold-start alert | `observe-alerts.ts:921-937` | `machine:cold_start` with enabling advice; `machine:laid_up` notice | source-verified |

## Full trace

1. **Public tool/action + schema.** `lay_up_machine({machineId})` (`machinery-logistics.ts:704-720`); `refuel({machineId, litres, grade:'winter'})`.
2. **Registration/availability.** `layUpToolEntry` order 72.8 and `refuelToolEntry` order 73 in `machineryToolEntries`; phase `M/A/E`.
3. **Handler.** Lay-up posts ledger, sets finance cash from `accountBalanceCents`, stamps machine and notice; winter refuel stamps `winterDiesel:true`.
4. **Engine mutation.** Night `applyMachineLayUp` and `applyMachineColdExposure` (`machinery-system.ts:990-1136`); cold loss reduces condition and recomputes resale (but bypasses `realisticResaleValueCents` haircut — FC-13 family).
5. **Scheduler/Night caller.** Both passes run under `clock.phase==='night'` (`machinery-system.ts:305-309`).
6. **Persisted state + invariants.** `laidUp`, `layUpYearIndex`, `layUpDay`, `layUpRequested`, `lastColdExposure*`, `coldExposureCount`, `winterDiesel`, `coldStartRiskPct`.
7. **Observation/alert.** `MACHINE_LAY_UP_NOTICE`, `MACHINE_COLD_EXPOSURE`, `FUEL_GELLING_RISK`, `machine:laid_up`, `machine:cold_start`.
8. **Ledger/NAV settlement.** One 8,500¢ posting; cold condition loss lowers `resaleValueCents` and NAV.
9. **Evidence class.** Source-verified; no runtime probe.

## Findings

- **FC-04 (High):** no un-lay transition and laid-up cutter can still be bound to work orders — the advertised "cannot be hitched" property is absent.
- **FC-11 (Medium):** unrefuelled cutter (`fuelTankL === undefined`) never takes cold exposure, so winter lay-up economics can be bypassed by not refuelling.
- **FC-13 (Low):** cold-exposure resale recompute uses `fullConditionValue×condition/100` rather than the shared appraisal helper, so NAV basis can diverge from sale quote.
