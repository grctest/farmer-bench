# Stage 04 — Settings and calibration — Skid loader

**Stage verdict: Fully functional (source-verified).**

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| 365-day tyre interval; `calibrate_equipment` resets clock | `calibration.ts:82,302` | source-verified |
| `configure_machine` records attachment per unit | `machinery-configure.ts:500-535` | source-verified |
| Attachment/config published by status (was a finding, now fixed) | `machinery.ts:758-759` | source-verified |
| Job requiring missing attachment rejected with actionable path | `application-constraints.ts:813-838`; `machine-capability.ts:338-364` | source-verified |

## Complete trace
- **Public tool/action:** `calibrate_equipment(kind="tyres")`, `configure_machine`.
- **Registration/availability:** single entries; tyres in `CALIBRATION_KINDS`.
- **Handler:** stamps `calibrationDays.tyres`/`configure.attachmentId`.
- **Engine mutation:** overdue tyres add 8% fuel uplift (`calibration.ts:362`).
- **Scheduler/Night:** uplift consumed in fuel burn.
- **Persisted state/invariants:** `configure`/`calibrationDays` persist.
- **Observation/alert:** status publishes `attachmentId`/`configure`/`installedOptions`.
- **Ledger/NAV:** fuel cost reflects persisted calibration.
- **Evidence class:** source-verified; `config-obs` resolved.
