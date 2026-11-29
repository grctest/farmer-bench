# Stage 04 — Settings and calibration — Grain truck + trailer

**Stage verdict: Fully functional (source-verified).** Configured state is now observable.

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| 365-day tyre interval; `calibrate_equipment` resets clock | `calibration.ts:82,302`; `CALIBRATION_KINDS:45` | source-verified |
| `configure_machine` records trailer config per unit | `machinery-configure.ts:500-535` | source-verified |
| Configured state published by status (was a finding, now fixed) | `tools/registry/machinery.ts:758-759` (`configure`, `installedOptions`) | source-verified |
| Overweight/misconfigured load rejected with actionable correction | `crop-haul.ts#haulLoadGate:60` | source-verified |

## Complete trace
- **Public tool/action:** `calibrate_equipment(kind="tyres")`, `configure_machine`.
- **Registration/availability:** single entries; tyres kind in `CALIBRATION_KINDS`.
- **Handler:** stamps `calibrationDays.tyres`, `machine.configure`.
- **Engine mutation:** overdue tyres add 8% fuel uplift (`calibration.ts#tyreFuelUpliftPct:362`); configure binds weight/ballast.
- **Scheduler/Night:** uplift consumed in `workOrderFuelBurnL`.
- **Persisted state/invariants:** `configure`/`calibrationDays` persist per machine ID.
- **Observation/alert:** status publishes `configure`/`installedOptions`; `buildObservation` infrastructure block.
- **Ledger/NAV:** fuel cost reflects persisted calibration state.
- **Evidence class:** source-verified; `config-obs` now resolved.
