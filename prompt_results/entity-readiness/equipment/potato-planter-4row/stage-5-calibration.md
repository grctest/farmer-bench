# Stage 5 — Settings, calibration: best and worst

**Stage verdict:** **Not functional for the planter-calibration mechanic**. `CALIBRATION_KINDS`/`CALIBRATION_INTERVAL_DAYS` correctly identify a 365-day `planter` interval and `calibrationOverdue`/`planterSeedErrorPct` compute a 12% error, but the only live consumer is a notice string; stand and yield never read the error (PP4-01). Separately, `calibrate_equipment` without `kind` is a free +1 condition exploit (PP4-06), the 200 lb/ac potato N target is not agent-visible (PP4-08), and the frost gate is caller-controlled (PP4-11). The 2,200 lb/ac rate and absent final-stand fraction are correctly catalog-backed.

**Persona/evidence:** seed not selected (no probe authorized), ruleset `standard`, horizon 365 days. All facts below are **source-verified**; no runtime-probed claim.

## Evidence matrix

| Gate | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Exposed — `planter` kind, 365-day interval, no-kind legacy branch | `engine/calibration.ts:35-63,202-235`; `tools/registry/machinery-logistics.ts:41-179` | source-verified | PASS (but PP4-06) |
| Executed — calibration lapse moves persisted population error | `machinery-system.ts:620-716` (notice only); `crop-completion.ts:584,650` | source-verified | **FAIL — PP4-01** |
| Effective — `applyCropWorkOrderCompletion` consumes real error, not caller stand | `crop-completion.ts:467-478,584,650` | source-verified | **FAIL — PP4-01** |
| Effective — 2,200 lb/ac seed rate, no final-stand fraction, no 0.955 corn factor | `crops/potato.json:33-39`; `catalog/seed-populations.ts:69,107-160`; `crop-completion.ts:549-554` | source-verified | PASS |
| Observable — 200 lb/ac N visible at planting | `economics.ts:121-137` only; `observability.ts:1240-1247`; `observe.ts:583-588` | source-verified | **FAIL — PP4-08** |
| Observable/economic — calibration is a real cost | `machinery-logistics.ts:64-75` (free condition), `:143-176` (stamp only) | source-verified | **FAIL — PP4-06** |
| Settled — seed population books into stand and survives ticks | `crop-completion.ts:640-678`; `agronomy.ts` per-tick | source-verified | PASS |

## Full trace

- **Public tool / action + exact schema.** `calibrate_equipment` action `calibrate`, phase `M/A/E` (`tools/registry/machinery-logistics.ts:41-49`), description documents both kind and no-kind branches. Generated schema admits `kind` (in shared keys) but the no-kind exploit is still callable (PP4-04/06). `plant_field` supplies `seedUnits`, `seedPlateId`, `meterSetting`, `targetPopulationPerAcre` (`registry-work-order-planting.ts:591-908`).
- **Registration / availability predicate.** `calibrateToolEntry` is spread into `machineryToolEntries` via `machinery.ts:841`; no phase/state gate beyond M/A/E. Unknown `kind` returns `VALIDATION_ERROR` with `validKinds` (`machinery-logistics.ts:76-90`).
- **Handler.** With `kind='planter'`: optional named worker is checked for employment/injury/fatigue (`:95-127`), `CALIBRATION_WORKER_HOURS.planter = 1` accrues pay/fatigue (`:128-142`), `calibrationDays[kind]` is stamped with `dayOrdinal(year,day)` (`:143-151`), next due ordinal uses `CALIBRATION_INTERVAL_DAYS[kind] = 365` (`:152-175`). With no `kind`: `withRecomputedResale(candidate, condition+1)` and no cost (`:64-75`, PP4-06).
- **Engine mutation.** Night machinery pass `applyCalibrationConsequences` loops active orders with progress this tick and a `calibrationDays` seam (`:628-642`), computes `calibrationOverdue(kind, stamp, now)` (`:643-644`), and for an overdue `plant` order emits `PLANTER_UNCALIBRATED` with `planterSeedErrorPct(true)=0.12` and `unevenEmergencePenaltyPct(0.12)=0.0144` interpolated into the message (`:690-702`). No state write of the error (PP4-01).
- **Scheduler / Night caller.** `createMachinerySystem.run` calls `applyCalibrationConsequences` each tick at `machinery-system.ts:297`. `calibrationFuelUpliftPct` also reads overdue flags for fuel burn (`calibration.ts:257-269`), but that is a fuel effect, not a stand effect.
- **Persisted state + invariants.** Only `machine.calibrationDays[kind]` is persisted; no population-error field is written. `cropStand.populationFactor`/`seedQuality`/`yieldPotentialPerAcre` are persisted from the unmodified effect (`crop-completion.ts:640-678`); invariants require integer money, not population (`invariants.ts:896-903`).
- **Observation / alert.** `PLANTER_UNCALIBRATED` notice has no `enablingTool` (`machinery-system.ts:692-701`), unlike other enabling-tool notices (`observe-alerts.ts:359-372`). `get_machinery_status` exposes `calibrationDays` (`machinery.ts:288`). No potato N recommendation in observation (PP4-08).
- **Ledger / NAV settlement.** A with-kind calibration consumes owner hours (unpriced) or named-worker pay through `updateWorkerDay` (`:128-142`); no cash post. The no-kind branch posts nothing (PP4-06). Stand errors, if they existed, would flow through `yieldPotential` → harvest lot value → NAV; today they do not (PP4-01).

Linked findings: PP4-01, PP4-06, PP4-08, PP4-11.
