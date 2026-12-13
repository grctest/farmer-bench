# Stage 1 - Orientation: grade, storage conditions, residue holds

Verdict: **WORKS** with a readout gap.

## What works

- `get_apiary_quality` (`foundation.ts` 757-870) returns per colony:
  `honeyGrade`, `honeyMoisturePct`, `honeyFloralPurityPct`, `storedGrade`,
  `storageLossPct`, `storageTempC`, `storageHumidityPct`, storage-derived
  buyer standing, `honeyWithdrawalUntilTick`/`honeyWithdrawalActive`, smoke
  taint, siting/drift exposure and `miteDynamics.withdrawalUntilTick`
  (`foundation.ts` 840-870).
- `manage_bees action=grade`/`honey_grade` (`registry-livestock-bees-actions.ts`
  1389-1432) reports state-derived grades and explicitly rejects caller
  moisture/purity/crystallized/residue labels as `ignoredArgs`.
- Observation alerts include smoke taint, withdrawal, and storage-related
  apiary alerts from `apiaryAlerts` (`bees.ts` 854-978), merged at
  `observe-views.ts` 4414.
- `get_residue_status` and the residue-lab tools are registered
  (`food-safety-residue-lab.ts`), with `clear_honey_residue` at order 63.73.

## What is broken for an agent

- The residue readout in `food-safety.ts#honeyResidueViolationActive`
  (986-993) reads `entry.chemicalResidueViolation` on `ApiaryState`, but the
  persisted flag lives on `entry.colony.chemicalResidueViolation`. The extra
  member is dead; the second check is the live one. It works but the stale
  field name misleads anyone reading the code. See F35-04.
- There is no explicit "storage quality risk" alert tied to the current
  storage climate; the agent must compare `storageTempC`/`storageHumidityPct`
  itself.

## Fix

- Remove the stale `entry.chemicalResidueViolation` read and keep the colony
  field as the single authority (F35-04).
