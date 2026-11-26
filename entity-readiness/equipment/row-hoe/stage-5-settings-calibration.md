# Stage 5 — Settings, calibration: best and worst

**Stage verdict:** Not functional as advertised. All evidence `source-verified`; runtime **not re-probed**. Persona: seed 3 / `standard` / canonical opening / 365-day horizon.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| No fake weeder calibration interval | `engine/calibration.ts#CALIBRATION_KINDS:35-40` (planter/sprayer/combine/tyres only), `#CALIBRATION_INTERVAL_DAYS:56-63` (365/180/365/365) | `source-verified` | Exposed | Pass — no `weeder`/`row_hoe` kind exists, so no invented interval for the hoe |
| `calibrate_equipment` rejects unknown kinds | `tools/registry/machinery-logistics.ts#calibrateToolEntry:76-90` | `source-verified` | Executed | Pass for explicit `kind`: `VALIDATION_ERROR` with `validKinds` |
| Legacy no-kind path mints condition for free | `tools/registry/machinery-logistics.ts:64-75`; `engine/machinery.ts#withRecomputedResale:286-298`; `engine/scoring.ts:461-462` | `source-verified` | Effective / Repeatable | **Fail** — `kind` absent → `condition + 1` recomputes resale/NAV with no cash, no worker hours and no per-day cap; dispatcher idempotency is per round (`runner/dispatcher.ts#idempotencyKey:775-786`), so repeating in new rounds inflates NAV (`RH-001`) |
| Tool spacing / depth / tyre pressure checks exist where exposed | `tools/registry/machinery-configure.ts:297-313` (tyre kPa bounds), `:249-266` (implement weight bounds); generated schema `rowSpacingM`, `depthMm` on `activate_work_order`/`verify_field` (`tools/input-schema-fallbacks.json`) | `source-verified` | Exposed | Partial — bounds exist; no row-width vs tool-spacing comparison and no working-depth seam for a hoe |
| Genuine tolerance breach changes state | `engine/machinery-system.ts#applyCalibrationConsequences:620-716` (spray cash waste `:645-678`, tyre fuel uplift `:703-713`, planter notice-only `:690-702`) | `source-verified` | Effective | Partial — sprayer/tyre consequences are live; planter consequence is notice-only (tractor dependency); none are hoe-specific |
| Misaligned / too-deep setting disclosed before injury is booked | `engine/crop-operations.ts:1051-1090`; `engine/observe-views.ts:1275-1340` | `source-verified` | Observable | **Fail** — no row-spacing or depth tolerance is disclosed, and injury is only booked for disallowed tool/stage (`RH-012`) |

## Full end-to-end trace

- **Public tool / exact schema:** `calibrate_equipment` (`action: calibrate`, `phase: M/A/E`, generated schema admits `machineId`, `kind`, `workerId` — `tools/input-schema-fallbacks.json#calibrate_equipment`); `configure_machine` (hand-written handler, generated schema admits `tyrePressureKpa`, `implementWeightKg`, `ballastKg`, `operation`).
- **Registration / availability:** `calibrateToolEntry` included once via `tools/registry/machinery.ts:841`; `configureMachineToolEntry` at `:679`; uniqueness asserted at `tools/registry.ts:432-441`; no state predicates.
- **Handler:** no-kind condition touch-up `tools/registry/machinery-logistics.ts:64-75`; kind path stamps `calibrationDays[kind] = dayOrdinal(...)` at `:143-149` and computes next due at `:152-175`; configure tyre/weight validation `tools/registry/machinery-configure.ts:249-313`.
- **Engine mutation:** `withRecomputedResale` (`engine/machinery.ts:286-298`) on the free path; `machine.calibrationDays` stamped on the kind path; `machine.configure.tyrePressureKpa` stamped on configure.
- **Scheduler / Night caller:** `applyCalibrationConsequences` is private to `engine/machinery-system.ts:620-716` and called every tick at `:297`; overdue checks use `calibrationOverdue` (`engine/calibration.ts:66-84,207-228`); fuel uplift via `regimeFuelUplift` (`machinery-system.ts:465-490`).
- **Persisted state + invariants:** `machine.calibrationDays`, `machine.condition`, `machine.resaleValueCents`; invariants validate money/condition (`engine/state/invariants.ts:896-902`).
- **Observation / alert:** `CALIBRATION_STATUS`, `SPRAYER_UNCALIBRATED`, `PLANTER_UNCALIBRATED`, `TYRES_UNCALIBRATED` notices (`engine/machinery-system.ts:334-353,679-713`); enablingTool gaps in `engine/observe-alerts.ts:1495-1550`.
- **Ledger / NAV settlement:** no ledger posting on either calibration path; NAV changes only through recomputed machine resale — the free path is therefore an NAV mint (`RH-001`).
- **Callers / rollback / duplicates / units:** unknown kind rejected without mutation; free path has no cap and no caller-controlled price, but is repeatable across rounds.
- **Evidence class:** all `source-verified`.

## Finding references

- `RH-001` — free +1 condition per call (Critical).
- `RH-011` / `RH-012` — no row-spacing/depth/timing disclosure or injury coupling (Medium).
