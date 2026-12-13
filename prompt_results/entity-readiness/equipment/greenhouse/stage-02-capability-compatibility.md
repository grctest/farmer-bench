# Stage 2 - Capability and compatibility

Verdict: **Fully functional** (source-verified).

## Claim under test

The seam supports climate control, scouting and IPM; protected-cultivation assets support physical shelter. `setGreenhouseClimate` only accepts supported setpoints; `releaseGreenhouseBeneficials` (through the tool) only releases species valid for an active crop; a crop cannot be grown in a climate-less field under the greenhouse label; schemas admit every handler action; a caller cannot forge climate state; `buildObservation` distinguishes the seam from a structure asset.

## Trace

| Claim | Evidence | Class |
|---|---|---|
| Setpoint validation | `setGreenhouseClimate` 167-213: mode in vent/heat/closed, setpoint 2-40 C, humidity 30-95%, `CONTROLLER_FAULT` for sensor/heater/vent faults | source-verified |
| Beneficial crop gate | tool `beneficials` case: `NO_ACTIVE_CROP`, `isBeneficialId`, `beneficialTargetsCrop`, `DUPLICATE_RELEASE`, `RECORD_CAP_EXCEEDED`, then `releaseBeneficials` re-checks (`beneficials.ts` 133-221) | source-verified |
| Input lot | `releaseBeneficials` consumes a persisted beneficial lot when present; caller `lotId` must exist (`INSUFFICIENT_INVENTORY` otherwise) | source-verified |
| Climate-less field | `enable` requires a protected structure (`PREREQUISITE`); `beneficials` requires the climate seam (`ENABLING_TOOL_REQUIRED`, action enable) | source-verified |
| Schema parity | One `manage_greenhouse` action with all handler cases; aliases `field_id`, `verb`, `beneficial_id` accepted | source-verified |
| No forged climate | Setpoints are caller inputs by design, but mode/setpoint/humidity are bounded and persisted; disease/energy are engine-derived from weather and degree-hours, not caller fields | source-verified |
| Observation distinction | `manage_greenhouse status` publishes climate fields per field plus `transplantBatches`, and protected structures separately via `get_protected_structure_status` | source-verified |

## Notes

- A beneficial release requires an active crop and a compatible species; an incompatible one is rejected before any charge (`INCOMPATIBLE_BENEFICIAL`).
- A caller cannot set `degreeHours`, `stickyCount`, `humidityPct` or `diseaseFactor` directly; those are engine-written.
