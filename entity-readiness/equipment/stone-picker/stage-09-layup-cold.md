# Stage 9 — Winter lay-up and cold start

**Status: Partially functional.** Charges, seams, exposure caps and the cold-start
risk math are live. The key advertised consequence — a laid-up picker cannot be
hitched — is absent, and a units mismatch disables the cold-start alert.

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| `applyMachineLayUp` charges 8,500¢ and changes stored state | source-verified | `MACHINE_LAY_UP_COST_CENTS=8500` (`machinery-system.ts:968`); tool `lay_up_machine` posts and stamps (`machinery-logistics.ts:751-775`); night pass `applyMachineLayUp` 990-1057 | pass |
| Laid-up picker cannot be hitched without an activation path | source-verified | `laidUp` written in 2 sites, observed in `observe-alerts.ts:931` and `observe-views.ts:1211`; **no read in activation, capability verdict, capacity, or scheduler** | **fail (SP-04)** |
| `machineColdExposureLossPct` caps 8%/night, 6 nights/year | source-verified | `machinery.ts#machineColdExposureLossPct` 1011-1028 (`Math.min(8, ...)`); `machinery-system.ts#applyMachineColdExposure` 1098-1118 (`exposureCount >= 6 ? 0 : ...`) | pass |
| `coldStartFailureRisk` applies 0.25 summer-diesel freeze penalty | source-verified | `machinery.ts#coldStartFailureRisk` 998-1004; `machinery-system.ts:183-185, 215, 1097` | pass |
| Un-lay-up / cold-start retry are real non-destructive transitions | source-verified | `layUpToolEntry` refuses `ALREADY_LAID_UP` for the same year (`machinery-logistics.ts:734-743`) and has no un-lay action; `refuel grade=winter` clears the cold penalty via `winterDiesel` (`machinery-logistics.ts:250-304`) | partial — no un-lay-up tool; cold-start risk is a probability modifier, not a hard failure/retry |

## Full trace

- **Public tool/action + exact schema.** `lay_up_machine` (action `lay_up_machine`,
  phase `M/A/E`, hand-written closed schema `{ machineId }`), `refuel` with
  `grade: 'winter'` (schema keys `machineId`, `litres`, `source`, `grade`),
  `get_machinery_status` (`laidUp`, `layUpYearIndex`, `coldStartRiskPct`, `winterDiesel`).
- **Registration/availability.** `layUpToolEntry` at `machinery.ts:1507`,
  `refuelToolEntry` at 1506; both single registry entries; dry-run wrapper enabled.
- **Handler.** `lay_up_machine.invoke` checks same-year duplicate and cash, posts
  `repairs`/`cash`, stamps `laidUp: true`, `layUpRequested: true`, `layUpYearIndex`,
  `layUpDay`, and emits `MACHINE_LAID_UP`.
- **Engine mutation.** Night `applyMachineLayUp` in `standard` only lays up machines
  with `layUpRequested === true` (and only once/year); in `realism_v1` it is automatic
  during the freeze calendar band. `applyMachineColdExposure` reduces condition and
  resale for exposed machines in the fuel regime, up to 6 nights/year, and emits
  `MACHINE_COLD_EXPOSURE`.
- **Scheduler/Night caller.** both night passes run from
  `createMachinerySystem.run` when `clock.phase === 'night'`
  (`machinery-system.ts:304-309`), after `runScheduledMaintenance`.
- **Persisted state + invariants.** `laidUp`, `layUpRequested`, `layUpYearIndex`,
  `layUpDay`, `lastColdExposureYearIndex`, `lastColdExposureDay`, `coldExposureCount`,
  `coldStartRiskPct`, `winterDiesel` (declared `machinery.ts:45-55`). No invariant
  ties `laidUp` to work-order binding.
- **Observation/alert.** `layUpMachine` status in `get_machinery_status`
  (`machinery.ts:282-284`); `machine:laid_up` low alert (`observe-alerts.ts:931-939`);
  cold-start alert **dead**: `coldStartRiskPct` stores 0.25 but
  `observe-alerts.ts:922` tests `>= 25` (SP-08).
- **Ledger/NAV settlement.** lay-up posts `repairs` debit / `cash` credit
  (`machinery-logistics.ts:751-767` and `machinery-system.ts:1012-1029`); cold exposure
  adjusts `resaleValueCents` via full-condition basis (`machinery-system.ts:1107-1114`),
  which feeds NAV (`scoring.ts:461`) — no cash posting for exposure.
- **Exact source symbols.** `tools/registry/machinery-logistics.ts#layUpToolEntry`, `#refuelToolEntry`;
  `engine/machinery-system.ts#applyMachineLayUp`, `#applyMachineColdExposure`, `#MACHINE_LAY_UP_COST_CENTS`, `#MACHINE_LAY_UP_NOTICE`;
  `engine/machinery.ts#machineColdExposureLossPct`, `#coldStartFailureRisk`, `#isFreezingSeason`;
  `engine/observe-alerts.ts` machine loop 921-949.
- **Evidence class.** source-verified; no runtime probe.
