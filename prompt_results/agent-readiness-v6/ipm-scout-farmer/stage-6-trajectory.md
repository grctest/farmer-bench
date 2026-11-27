# Stage 6: Trajectory — IPM scout farmer

## Stage verdict

Fully functional at the technical layer (source-verified; runtime not re-probed).

## Scope

Live completed-order resistance in `fieldMoaResistance` versus `projectResistanceTrajectory`; same-mode streaks, under-dose/tank-mix increments, thresholds and multi-season persistence.

## Evidence matrix

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `get_field_status` / resistance read tools; `sprayThresholdBlock` refusal on extreme resistance | source-verified |
| Provider schema / fallback | `modeOfAction`/`moa` keys registered | source-verified |
| Dispatcher validation | `sprayThresholdBlock` reads persisted mode history | source-verified |
| Handler | `engine/application-constraints.ts#resistanceFactorAfterSpray` (1527) with `RESISTANCE_SAME_MODE_TRIP=2` (1516) and under-dose increment 0.15 | source-verified |
| Engine mutation | `fieldMoaResistance` persisted per field; `agronomy.ts:333` calls `projectResistanceTrajectory` for the live readout | source-verified |
| Scheduler / Night caller | `agronomy.ts` night/settlement pass updates resistance from completed sprays | source-verified |
| Persisted state / invariants | `fieldMoaResistance` checked by `state/invariants.ts` | source-verified |
| Observation / alert | `observe-alerts.ts` publishes resistance warnings | source-verified |
| Ledger / NAV / scoring | Resistance lowers efficacy and quality at completion; no separate posting | source-verified |

## Positive path

Rotating modes resets the streak and keeps the resistance factor low; a projection matches the live completed-order value.

## Negative / guard path

A same-mode streak ≥2 or an under-dosed pass increments the factor and `sprayThresholdBlock` refuses an extreme same-mode booking.

## Exact source citations

- `src/farmbench/engine/application-constraints.ts#resistanceFactorAfterSpray`, `#RESISTANCE_SAME_MODE_TRIP`
- `src/farmbench/engine/pests.ts#projectResistanceTrajectory`
- `src/farmbench/engine/agronomy.ts:333`
- `src/farmbench/engine/agronomy.ts#fieldMoaResistance`

## Evidence labels

**source-verified**; no runtime probe.

## Stage-specific findings

No source-verified defect at this stage; the projection has a live caller in `agronomy.ts:333`.
