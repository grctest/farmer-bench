# Stage 04 — Settings and calibration — Second grain truck

**Stage verdict: Fully functional (source-verified).** Per-unit settings now observable.

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| 365-day tyre interval; `calibrate_equipment` resets clock on correct truck ID | `calibration.ts:82,302`; `machinery-configure.ts:500-535` | source-verified |
| `configure_machine` records trailer config per unit | `machinery-configure.ts:500-535` | source-verified |
| Configured state published by status (was a finding, now fixed) | `tools/registry/machinery.ts:758-759` | source-verified |

## Complete trace
- **Public tool/action:** `calibrate_equipment(kind="tyres")`, `configure_machine` with machineId.
- **Registration/availability:** single entries; tyres in `CALIBRATION_KINDS`.
- **Handler:** stamps `calibrationDays.tyres`/`configure` on the named unit only.
- **Engine mutation:** overdue tyres add 8% fuel uplift (`calibration.ts#tyreFuelUpliftPct:362`).
- **Scheduler/Night:** uplift consumed in `workOrderFuelBurnL`.
- **Persisted state/invariants:** per-unit `configure`/`calibrationDays` persist.
- **Observation/alert:** status publishes `configure`/`installedOptions` per unit.
- **Ledger/NAV:** fuel cost reflects per-unit calibration.
- **Evidence class:** source-verified; `config-obs` resolved.
