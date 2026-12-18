# Stage 5 — Settings and calibration: best and worst

**Stage verdict: Partially functional.** Evidence: source-verified.

## Requirement → implementation trace

| Requirement | Source authority | Assessment |
|---|---|---|
| `CALIBRATION_KINDS` / `CALIBRATION_INTERVAL_DAYS` (planter 365, sprayer 180, combine 365, tyres 365) apply only where genuinely exposed | `engine/calibration.ts# CALIBRATION_KINDS` (39–52), `#CALIBRATION_INTERVAL_DAYS` (76–91) | ✅ constants exist with those values |
| Calibration consequences are live | `engine/machinery-system.ts#applyCalibrationConsequences` (1215–1478) has real debits/state writes for spray (over-apply waste), plant (population error), irrigate (uniformity), till (depth), mow (forage quality), bale (bale quality) and tyres (notice); `#regimeFuelUplift` (979–1019) adds combine/planter/sprayer/tyre/depth fuel uplift | ✅ for those machines |
| Defoliator height / lifter depth / cleaner setting checked where exposed | No such setting seam exists. The set's only capability is `harvest`; no `defoliate` operation (stage 4/design). `deliveredCalibrationDays` maps `harvest → 'combine'` for any harvest-capable machine | ⚠ see finding BEET-AUD-05 |
| Bad setting disclosed before sugar/tare booked | General notices are published (`CALIBRATION_STATUS`, tyre notice, spray/plant/etc.); no beet-specific setting tolerance exists to disclose | ⚠ partial |

## Why partial

`src/farmbench/tools/registry/machinery.ts#deliveredCalibrationDays` stamps `calibrationDays.combine` for the beet set (capability `harvest`), and `deliveredCalibrationDays` is called unconditionally at purchase/lease (lines 1238–1248) and by the calibration kit. But `engine/machinery-system.ts#regimeFuelUplift` gates the `combine` overdue fuel uplift on `isCatalogCombine(machine)`, which is true only for `kind === 'combine'` or a machine with a grain tank. The beet set is `kind: 'specialist'`, `grain_tank_bu: null`, so the stamp has no consumer. `applyCalibrationConsequences` has no `overdue('combine')` branch either. `tyres` remains live for every machine. There is no persisted defoliator-height, lifter-depth or cleaner setting, so `applyCalibrationConsequences` cannot move sugar/tare for a genuine beet-setting tolerance breach.

## Complete loop trace

Exposed: `calibrate_equipment` is provider-visible (`machinery-logistics.ts:112`) with a `kind` enum; status exposes `calibrationDays`. ✅ Reachable: a calibration order can be booked for kinds the schema admits. ✅ Executed/Effective: consequences move real state for spray/plant/irrigate/till/mow/bale/tyres, not for `combine` on a specialist. ⚠ Observable: notices published. ✅ Settled/durable: calibration stamps persisted; invariant coverage exists. ✅ Repeatable: intervals deterministic. ✅

## Evidence matrix

| Symbol | What it proves | Class |
|---|---|---|
| `calibration.ts# CALIBRATION_KINDS/#CALIBRATION_INTERVAL_DAYS/#calibrationOverdue` | published kinds/intervals | source-verified |
| `machinery-system.ts#applyCalibrationConsequences` | real debits/state writes for genuine kinds | source-verified |
| `machinery-system.ts#regimeFuelUplift/#isCatalogCombine` | combine uplift gated to real combines | source-verified |
| `machinery.ts#deliveredCalibrationDays` | harvest → combine stamp written to beet set | source-verified |
| `equipment.json:893–903` | specialist kind, no grain tank | committed-artifact |

## Findings

- **BEET-AUD-05 (Low)** — dead `combine` calibration stamp; no defoliator/lifter/cleaner settings modeled. Exact fix and regression scenarios in `findings-and-fixes.md`.
- The stage's "partially functional" verdict reflects that a specialist root harvester has no machine-specific calibration mechanic; this is reported as support partiality, not as a core-loop blocker.
