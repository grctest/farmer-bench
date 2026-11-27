# Stage 9 — Winter lay-up and cold start

Stage verdict: **Partially functional**. Evidence class: **source-verified**.

The 8500¢ lay-up charge, `laidUp`/`layUpYearIndex` stamping, 8%-per-night / 6-nights-per-year exposure cap and the 0.25 summer-diesel-in-freeze penalty are all live on Night ticks. Two gaps: a laid-up roller is still dispatchable (R-05) and cold exposure only applies to machines in the manufactured fuel regime, so an unrefuelled roller takes no cold-soak damage (R-08).

## Evidence matrix

| Claim | Class | Source symbol / file:line | Gate |
|---|---|---|---|
| Lay-up charges 8500¢ once per machine per year | source-verified | `src/farmbench/engine/machinery-system.ts:968,990-1057`; `src/farmbench/tools/registry/machinery-logistics.ts:705-790` | Executed, Settled |
| `layUpRequested` path in standard, automatic in realism_v1 | source-verified | `machinery-system.ts:991-1002`; `lat.md/machinery-labor.md` (committed-artifact intent) | Reachable |
| Cold exposure cap 8%/night, 6 nights/year | source-verified | `src/farmbench/engine/machinery.ts:1011-1028`; `machinery-system.ts:1098-1117` | Effective |
| Cold-start 0.25 penalty for summer diesel | source-verified | `machinery.ts:998-1004`; `machinery-system.ts:1097` | Effective |
| Cold-soak requires `fuelTankL !== undefined` | source-verified | `machinery-system.ts:1087` | Effective (R-08) |
| No dispatch gate for `laidUp` | source-verified | `src/farmbench/engine/scheduler/machine-capability.ts:68-104`; `src/farmbench/engine/scheduler/index.ts:567-586` | Executed (R-05) |
| Lay-up reversal / cold-start retry are non-destructive | partial | no un-lay-up tool found; `machinery-repair.ts` restarts out-of-service machines | Recoverable (R-05) |

## Full trace

- **Public tool / action + exact schema:** `lay_up_machine` (domain `machinery`, action `lay_up_machine`, phase `M/A/E`, **hand-written closed schema** `{ machineId: string }` with `additionalProperties: false` at `machinery-logistics.ts:711-719`; `dry_run` injected by `exportToolSchemas` for the machinery domain at `registry.ts:615-629`), `refuel` with `grade: 'winter'`, `get_machinery_status`.
- **Registration / availability predicate:** `layUpToolEntry` `machinery-logistics.ts:705`; no availability predicate; Night stamp via `createMachinerySystem.run` `machinery-system.ts:305-309`.
- **Handler:** `layUpToolEntry.invoke` `machinery-logistics.ts:714-790`; `applyMachineLayUp` `machinery-system.ts:990`; `applyMachineColdExposure` `machinery-system.ts:1064`.
- **Engine mutation:** `laidUp`/`layUpRequested`/`layUpYearIndex`/`layUpDay` stamped `machinery-logistics.ts:764-771`; condition and resale decremented nightly `machinery-system.ts:1107-1118`; `coldExposureCount`/`lastColdExposureDay` persisted `:1115-1117`.
- **Scheduler / Night caller:** `createMachinerySystem.run` calls `applyMachineOdometer`, `applyMachineLayUp`, `applyMachineColdExposure` only at `clock.phase === 'night'` (`machinery-system.ts:304-309`).
- **Persisted state + invariants:** `layUpRequested`, `laidUp`, `layUpYearIndex`, `layUpDay`, `winterDiesel`, `coldStartRiskPct`, `coldExposureCount`; invariants validate condition bounds and ledger cash `invariants.ts:89`.
- **Observation / alert:** `MACHINE_LAID_UP` notice `machinery-system.ts:1042-1054`; `MACHINE_COLD_EXPOSURE` notice `machinery-system.ts:1124-1134`; `laidUp`, `layUpYearIndex`, `layUpDay`, `winterDiesel`, `coldStartRiskPct` in `get_machinery_status` `machinery.ts:262-284`.
- **Ledger / NAV settlement:** `postLedgerEntry` / `applyEffects` debit `repairs` and credit `cash` for 8500¢ `machinery-logistics.ts:743-756`, `machinery-system.ts:1012-1029`; NAV falls via condition/resale `scoring.ts:461`.
- **Exact source symbols:** `MACHINE_LAY_UP_COST_CENTS` `machinery-system.ts:968`; `MACHINE_LAY_UP_NOTICE` `machinery-system.ts:971`; `applyMachineLayUp` `machinery-system.ts:990`; `applyMachineColdExposure` `machinery-system.ts:1064`; `machineColdExposureLossPct` `machinery.ts:1011`; `coldStartFailureRisk` `machinery.ts:998`; `isFreezingSeason` `machinery.ts:939`.

## Result

The lay-up/cold physics are live and settle, but the stored state does not actually block winter work (R-05), and the cold-soak consequence does not reach a roller that was never refuelled (R-08). No un-lay-up tool exists, so reversal is incomplete.
