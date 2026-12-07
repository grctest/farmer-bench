# Stage 4 — Settings, moisture and calibration

**Question:** Does baling read actual forage moisture, refuse/penalise wet bales with a real Night combustion consequence, persist bale settings, and does the baler calibration kind have a live consequence?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | **Fail** — calibration debit is bound to the tractor and the notice-path lot id never matches | source-verified |
| Observable & recoverable | Partial | source-verified |
| Settled & durable | Pass (combustion settles at Night) | source-verified |
| Repeatable & economical | Not re-probed | — |

## Evidence matrix

| Claim | Location | Class | Verdict |
|-------|----------|-------|---------|
| Safe band 15–18%, cut band 20–30%, from alfalfa handling profile | `src/farmbench/engine/forage.ts:80` `FORAGE_CROPS` | source-verified | Pass |
| Moisture is state-derived (weather/drying), not a caller label | `beginForageCut` `:517`, `advanceCuring` `:568` | source-verified | Pass |
| ≥22% refuses baling (`WET_BALING_COMBUSTION_RISK`) | `WET_BALING_SEVERE_MOISTURE_PCT` `:157`; `baleForage` `:922` | source-verified | Pass |
| 18–22% bales carry a stamped combustion risk | `baleForage` `:1017`; `combustionRiskPct` lot field | source-verified | Pass |
| Night spontaneous combustion draws loss | `advanceForageNight` `src/farmbench/engine/forage.ts:680`, called from `src/farmbench/engine/labor-system.ts:502` | source-verified | Pass |
| `baler` is a calibration kind, 365 d interval | `CALIBRATION_KINDS` `src/farmbench/engine/calibration.ts:54`; `CALIBRATION_INTERVAL_DAYS` `:95` | source-verified | Pass |
| Bale settlement reads `calibrationDays['baler']` from `order.machineId` | `src/farmbench/engine/forage.ts:1274` | source-verified | **Fail: `order.machineId` is the tractor** |
| `calibrationOverdue` treats a missing stamp as overdue | `src/farmbench/engine/calibration.ts:304`, `:317` | source-verified | Pass |
| Purchase stamps no `baler` calibration | `deliveredCalibrationDays` `src/farmbench/tools/registry/machinery.ts:332` (only plant/spray/harvest) | source-verified | **Fail: new baler is overdue from day 0** |
| Machinery-system notice debit looks up lot `L-${order.id}` | `src/farmbench/engine/machinery-system.ts:1358` | source-verified | **Fail: lots use canonical ids, not `L-<order>`** |

## Trace

`manage_forage schedule bale_forage` → order completes → `applyForageWorkOrderCompletion` (`forage.ts:1223`) → finds `baler = machines.find(m => m.machineId === order.machineId)` (tractor) → `calibrationOverdue('baler', tractor.calibrationDays?.['baler'], ...)` → true because a tractor has no baler stamp → `baleQualityFactor` multiplied by `1 − 6%` → `baleForage` prices the lot → Night `applyCalibrationConsequences` (`machinery-system.ts:1166`) also tries to debit the lot by `L-${order.id}` and finds nothing.

## Specifics and gaps

- Bale density/size settings are not persisted on the lot; only moisture, quality, storage and combustion risk are.
- **BALER-01:** because the lookup reads the tractor, calibrating the actual baler can never clear the 6% debit, and a fresh baler is penalised immediately. See `findings-and-fixes.md`.
