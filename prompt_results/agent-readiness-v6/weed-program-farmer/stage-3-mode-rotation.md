# Stage 3: Mode rotation — weed-program farmer

## Stage verdict

Partially functional (source-verified; runtime not re-probed).

## Scope

Mode-of-action recording across sequential passes, same-mode streaks, rotation resets, under-dose/tank-mix increments, resistance gate and completed-order truth.

## Evidence matrix

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `spray_field` / `activate_work_order` | source-verified |
| Provider schema / fallback | `productId`, `rateLPerAcre`, `tankMixIds`, `machineId` keys registered | source-verified |
| Dispatcher validation | `createSprayWorkOrder` enforces setup/rate/inventory gates | source-verified |
| Handler | `tools/registry/field-work-resistance.ts#withRecordedSprayMode` (36-66) stamps `modeOfAction` from `productMode(id) ?? id` | source-verified |
| Engine mutation | `agronomy.ts#fieldMoaResistance` persists per-field resistance; `application-constraints.ts#resistanceFactorAfterSpray` (1527) increments under-dose/same-mode/tank-mix; `RESISTANCE_SAME_MODE_TRIP=2` | source-verified |
| Scheduler / Night caller | Resistance consumed by `sprayThresholdBlock` at booking | source-verified |
| Persisted state / invariants | `assertStateInvariants` checks resistance bounds | source-verified |
| Observation / alert | `observe-alerts.ts` publishes resistance warnings | source-verified |
| Ledger / NAV / scoring | Resistance lowers efficacy/quality at completion | source-verified |

## Positive path

Rotating modes resets the streak and holds the factor low; a streak ≥2 adds 0.1 per extra pass and extreme resistance refuses booking.

## Negative / guard path

Under-dosing adds 0.15 and an antagonistic tank mix adds 0.05; these reach the persisted factor rather than a notice alone.

## Exact source citations

- `src/farmbench/tools/registry/field-work-resistance.ts#withRecordedSprayMode`
- `src/farmbench/engine/agronomy.ts#fieldMoaResistance`
- `src/farmbench/engine/application-constraints.ts#resistanceFactorAfterSpray`, `#RESISTANCE_SAME_MODE_TRIP`

## Evidence labels

**source-verified**; no runtime probe.

## Stage-specific findings

- **M-41-2 (Medium):** `withRecordedSprayMode` falls back to `effect.productId` as the mode when `PRODUCT_MODE` has no entry (`field-work-resistance.ts:42`). Two chemically distinct unlabelled products never share a streak, so rotation credit can be earned by switching product ids without switching mode.
