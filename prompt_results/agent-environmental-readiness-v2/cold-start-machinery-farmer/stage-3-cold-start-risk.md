# Stage 3 — Cold-start risk (`coldStartFailureRisk`, `COLD_START_UPSET_PCT`)

Summer diesel in freezing weather must create a real, calibrated failure risk.

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Constant | `COLD_START_UPSET_PCT = 0.25` | `src/farmbench/engine/machinery.ts:1491` |
| Helper | `coldStartFailureRisk(winterDiesel, freezing)` | `src/farmbench/engine/machinery.ts:1494-1500` |
| Behaviour | `0` when not freezing; `0` on winter diesel; `0.25` otherwise | `:1498-1499` |
| Persisted field | `coldStartRiskPct` (percent, 0..100) | `src/farmbench/engine/machinery.ts:58-65` |
| Writers | machinery wear pass, cold exposure, observation comparator | `src/farmbench/engine/machinery-system.ts:378-383,500,517,523,2589` |
| Dispatch consequence | `COLD_START_REFUSED` | `src/farmbench/engine/scheduler/machine-capability.ts:266-284` |
| Tool path | `refuel` winter grade stamps `winterDiesel` | `src/farmbench/tools/registry/machinery-logistics.ts:905,934,993` |
| Evidence class | source-verified | |

## Per-stage trace

- **Tool/schema:** `refuel` (grade argument) and `get_machinery_status` expose the risk and its mitigation.
- **Registration/availability:** `refuel` is a registry entry (`machinery-logistics.ts:761`).
- **Handler:** `coldStartFailureRisk` is a pure helper; `refuel` writes `winterDiesel`.
- **Engine mutation:** the Night wear pass adds `coldRisk` to the breakdown probability
  (`machinery-system.ts:441-448`) and stamps `coldStartRiskPct`.
- **Scheduler/Night caller:** dispatch refuses a cold start outright when summer diesel is in a freezing
  machine (`machine-capability.ts:266-284`).
- **Persisted state/invariants:** `winterDiesel` and `coldStartRiskPct` live on `MachineState`.
- **Observation/alert:** `FUEL_GELLING_RISK` notice (`machinery-system.ts:2257-2266`); status field
  (`registry/machinery.ts:741-748`).
- **Ledger/NAV:** no direct post; refusal prevents unprofitable work.
- **Source symbol file:line:** `src/farmbench/engine/machinery.ts:1491-1500`.
- **Evidence class:** source-verified.

## Verdict

**Functional, with a no-tank gap.** The upset is calibrated as a single 0.25 probability band (not severity
scaled). The gap is that `coldStartRiskPct` is `null` for machines without a fuel tank, and the breakdown-uplift
path only applies `coldRisk` when `inRegime` is true (`machinery-system.ts:384-386,441-448`), so an implement
that is `winterExposureEligible` but has no tank/calibration seam computes a water-freeze risk that never
raises breakdown probability. Findings F2, F3.
