# Stage 4 — Settings and calibration (best and worst)

Verdict: **Not functional**. The published windows, rotor-loss/dockage helpers and the "calibrate to clear the 2% base loss" mechanic exist as source but do not reach graded bushels on any public harvest path. A different, inconsistent model runs instead.

## Evidence matrix

| Claim | Status | Evidence class | Source symbol(s) | Gate |
|---|---|---|---|---|
| `COMBINE_SETTING_WINDOWS` concave 4–20 mm, fan 600–1200 rpm, speed ≤8 kph | Helper exists and matches | source-verified | `engine/machinery.ts:1033-1039` | Exposed (helper) |
| `combineRotorLossPct` = base 2 +1 out-of-window concave, +1 fan, +1.5/kph over 8, cap 12% | Helper exists and matches | source-verified | `engine/machinery.ts:1042,1054-1080` | Exposed (helper) |
| `crackedGrainDockPct` capped at 4% | Helper exists and matches | source-verified | `engine/machinery.ts:1083-1099` | Exposed (helper) |
| Helpers consumed by `applyCombineLoss` at settlement | **Dead on public paths** — lot already stamped `combineLossApplied:true` | source-verified | `engine/machinery-system.ts:736-824` vs `engine/crop-completion.ts:1152-1166`, `engine/harvest.ts:469-471` | Effective ✗ |
| `calibrate_equipment kind=combine` clears 2% base rotor loss | **False** — calibration stamps `calibrationDays.combine` but the only live combine effect is a 5% fuel uplift when overdue | source-verified | `tools/registry/machinery-logistics.ts:41-179`; `engine/calibration.ts:61,202-228,257-266`; `engine/machinery-system.ts:778-782` | Effective ✗ |
| Too-fast pass visibly lowers graded bushels | Partially — a live loss model exists but uses different thresholds (speed >7 kph) | source-verified | `engine/harvest.ts:189-239`; `engine/crop-completion.ts:995-999,1188` | Effective (different model) |
| 365-day combine calibration interval | Confirmed | source-verified | `engine/calibration.ts:56,61` | Reachable |

## Full trace

**Public tool / action + exact schema.** `calibrate_equipment` (`tools/registry/machinery-logistics.ts:41-179`, action `calibrate`, phase `M/A/E`) accepts `machineId`, `kind` (`planter|sprayer|combine|tyres`), `workerId`/`operatorId`. Combine settings are passed on harvest order creation (`tools/registry-work-order-harvest.ts:160-228`) with aliases `cylinderConcave/concaveClearanceMm`, `fanSpeed/fanRpm`, `groundSpeed/speedKmh`, `rotorSpeed`, `sieveOpening`; bounds enforced at `:182-218`. Schema admission confirmed via fallback keys for both tools.

**Registration / availability predicate.** `calibrateToolEntry` spliced once at `tools/registry/machinery.ts:841`; no `available`/`prerequisite` predicate. All relevant tools provider-visible and non-placeholder (`tools/registry.ts:520-522`).

**Handler → engine mutation.** `calibrate_equipment` stamps `machine.calibrationDays[kind] = dayOrdinal(...)` (`machinery-logistics.ts:143-151`) and optionally accrues worker pay/fatigue (`:102-142`). It does **not** write `machine.combineSettings`. Harvest settings are stored on `order.effectData` (`registry-work-order-harvest.ts:220-228`).

**Scheduler / Night caller.** `applyCombineLoss` (`engine/machinery-system.ts:736-824`) is called every tick from `createMachinerySystem` (`:298`). For a completed harvest order with a regime machine it computes `rawLoss = combineRotorLossPct(settings)` and subtracts the base when not `calibrationOverdue('combine')` (`:785-789`), then writes a reduced lot (`:797-808`). **However** it first checks `hasCombineLossApplied(lot)` (`:796`), and every public harvest lot is created by `crop-completion.ts:1152-1166` with `combineLossApplied: true` (`:1162`), causing `harvestToInventory` to stamp the seam (`engine/harvest.ts:469-471`). The settlement path therefore short-circuits for all dispatcher harvests. The live loss is applied earlier by `combineLossFromSettings(effectData, price)` (`crop-completion.ts:995-999`), which uses distinct thresholds (speed >7/+1.2/kph over 10, concave >20, fan <600/<1300, sieve, rotor) with a 25% loss cap and no base-loss/calibration term (`engine/harvest.ts:189-239`). `calibrationOverdue('combine')` is consumed for fuel only through `regimeFuelUplift` (`machinery-system.ts:471-478`, `calibration.ts:257-266`), not for graded bushels.

**Persisted state + invariants.** `calibrationDays` validated as seam (`invariants-foundation.ts` machine seams); `combineSettings` bounds validated at `invariants-foundation.ts:324-346`, but no tool writes `combineSettings`, so `applyCombineLoss`'s gate `machine.calibrationDays === undefined && machine.combineSettings === undefined` (`machinery-system.ts:751-757`) is effectively satisfied only by calibration.

**Observation / alert.** `get_machinery_status` exposes `calibrationDays` (`tools/registry/machinery.ts:288`); overdue combine would surface a `CALIBRATION_STATUS` notice (`machinery-system.ts:334-353`) and fuel uplift, but no `COMBINE_SETTINGS_LOSS` notice is emitted on public harvests because the path short-circuits.

**Ledger / NAV settlement.** `combineLossFromSettings` reduces `harvestedQuantity` via `combineQuantityFactor` (`crop-completion.ts:999,1155-1160`) and sets `crackedDowngrade` when `crackedGrainPct > 0.08` (`:1148`), so a fast pass does lower graded bushels/value — but under the *wrong* published math and with no calibration credit. Calibration spent 2 worker-hours (`calibration.ts:51`) plus optional pay, with no bushel return.

**Exact source symbols.** `engine/machinery.ts:1033-1099`; `engine/machinery-system.ts:298,736-824`; `engine/harvest.ts:189-239,469-471`; `engine/crop-completion.ts:995-999,1148,1152-1166`; `tools/registry/machinery-logistics.ts:41-179`; `tools/registry/work-order-harvest.ts:160-228`; `engine/calibration.ts:51,56,61,202-228,257-266`.

**Evidence class.** `source-verified` throughout. No runtime probe; the dead-path conclusion is a source-derivable fact (caller stamps the seam the callee checks).

## Gate assessment

Exposed ✓ (helpers/tools) · Reachable ✓ (`calibrate_equipment`, combine settings on work orders) · Executed ✓ (calibration stamps state; `applyCombineLoss` is invoked but no-ops) · **Effective ✗** (CC9-001, CC9-007) · Observable+recoverable ✗ (no honest loss notice, no calibration payoff disclosure) · Settled+durable ✓ for the lots that are minted · Repeatable+economical ✗ (calibration cost has no advertised effect).
