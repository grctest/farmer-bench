# Stage 9 — Winter lay-up and cold start

Lay-up must charge 8,500¢, protect the stored machine, and make it unavailable;
cold exposure must cap at 8% per night and 6 nights per year with a 0.25
summer-diesel freeze penalty. The charge and exposure caps are live; the
un-hitch and un-lay transitions are not.

## Evidence matrix

| Claim | Source symbol / location | Class | Gate |
|---|---|---|---|
| `applyMachineLayUp` charges 8,500¢ and stamps `laidUp`/`layUpYearIndex` | `machinery-system.ts#MACHINE_LAY_UP_COST_CENTS` (968), `#applyMachineLayUp` (990-1057) | source-verified | Executed / Settled |
| Tool `lay_up_machine` posts the same cost immediately and sets `layUpRequested` | `machinery-logistics.ts#layUpToolEntry` (705-809) | source-verified | Executed / Settled |
| Cold exposure cap 8%/night and 6 nights/year | `machinery.ts#machineColdExposureLossPct` (1011-1028), `machinery-system.ts:1098-1103` | source-verified | Effective |
| Summer diesel freeze penalty 0.25 | `machinery.ts#coldStartFailureRisk` (997-1004) | source-verified | Effective |
| Cold exposure only for machines with `fuelTankL !== undefined` | `machinery-system.ts:1086-1087` | source-verified | Effective (regime-scoped) |
| `laidUp` does NOT gate capacity or work-order binding; no writer clears it | `capacity.ts:87-93`; `machine-capability.ts:74-104`; all `laidUp` readers at observe-alerts.ts:931, observe-views.ts:1211, machinery-system.ts:1088 | source-verified | Effective — **MUL-006** |
| No un-lay-up or explicit cold-start retry tool exists | no `unlay*` name in registry; `coldStartFailureRisk` is only a probability uplift | source-verified | Recoverable — **MUL-006** |

## Full trace

- **Public tool/action + exact schema.** `lay_up_machine` (`domain: machinery`,
  `action: lay_up_machine`, phase `M/A/E`) has a hand-written closed schema
  (`{machineId}` only, `additionalProperties:false`, `machinery-logistics.ts:714-720`).
  There is no `unlay_machine` counterpart.
- **Registration / availability predicate.** `layUpToolEntry` is the last entry
  of `machineryToolEntries` (`machinery.ts:1507`); registered once, phase
  `M/A/E`.
- **Handler.** `layUpToolEntry.invoke` refuses unknown machine, already-laid-up
  this year and insufficient cash; posts the ledger; stamps `laidUp: true`,
  `layUpRequested: true`, `layUpYearIndex`, `layUpDay` (724-807).
- **Engine mutation.** In `realism_v1` the Night pass auto-lays-up idle machines
  in the freeze window; in `standard` it lays up only machines with
  `layUpRequested === true` (`machinery-system.ts:990-1001`). `applyMachineColdExposure`
  reduces `condition` and `resaleValueCents` for un-stored machines in the fuel
  regime (1064-1136).
- **Scheduler / Night caller.** `createMachinerySystem#run` calls
  `applyMachineOdometer`, `applyMachineLayUp`, and `applyMachineColdExposure`
  only at `clock.phase === 'night'` (304-309).
- **Persisted state + invariants.** `laidUp`, `layUpYearIndex`, `layUpDay`,
  `coldExposureCount`, `lastColdExposureDay/YearIndex`, `coldStartRiskPct`
  persist on `MachineState`; all are bounded in state seams.
- **Observation / alert.** `MACHINE_LAID_UP` notice (971,1042-1054),
  `MACHINE_COLD_EXPOSURE` notice (1124-1135), `coldStartRiskPct` and `laidUp`
  in `get_machinery_status` (`machinery.ts:279-284`) and in
  `observe-alerts.ts:921-937` (the laid-up alert's `enablingTool` is
  `lay_up_machine`, i.e. the tool that caused the state, not one that clears it).
- **Ledger / NAV settlement.** `repairs` debit / `cash` credit of 8,500¢
  (`machinery-logistics.ts:751-767`); NAV follows condition-driven
  `resaleValueCents`.
- **Exact symbols:** `applyMachineLayUp`, `layUpToolEntry`,
  `applyMachineColdExposure`, `machineColdExposureLossPct`,
  `coldStartFailureRisk`, `MACHINE_LAY_UP_COST_CENTS`, `capacityResourcesForState`,
  `machineCapabilityVerdict`.
- **Evidence class:** source-verified.

## Gate results

Exposed PASS · Reachable PASS · Executed PASS · Effective **FAIL (hitch gate)**
(MUL-006) · Observable PASS · Settled PASS · Recoverable **FAIL** (MUL-006) ·
Repeatable PARTIAL (year stamp prevents re-charge, but no spring re-activation).

**Stage verdict: partially functional.** Finding MUL-006.
