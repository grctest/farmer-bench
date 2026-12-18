# Stage 1 - Orientation

## What works (source-verified)

- `get_apiary_quality` (`src/farmbench/tools/registry/foundation.ts#apiaryQuality`,
  778-900) returns per colony: honey grade, moisture/purity, buyer standing,
  extraction labour, withdrawal tick and active flag, split readiness and
  blockers, winter risk, forage index, siting/drift, `storedGrade`,
  `storageLossPct`, `storageTempC` and `storageHumidityPct` (892-895).
- `manage_bees action=inspect` returns the full apiary entry, including
  `storageDays`, honey kg and the `apiaryObservationProjection`
  (`registry-livestock-bees.ts`, 177-200).
- `manage_bees` also routes `grade`/`honey_grade`, `storage`/`dry_storage`,
  `extraction`, `forage`, `standing`, `clean_storage` and the contract actions
  (`registry-livestock-bees.ts`, 254-271).
- Observation carries a persisted taint readout and a hold countdown with
  distinct ids and enabling tools (`observe.ts`, 1697-1727, 4495-4513), fed by
  `apiaryStorageAlerts` (`observe-alerts.ts`, 2735-2782).
- `get_bee_treatment_guard` reports live mite load, honey on the hive,
  withdrawal days remaining and the lot hold (`tools/livestock/bees.ts`, 19-92).

## Gaps for an agent

- The three grade readouts do not agree: `get_apiary_quality` prefers the
  persisted storage grade, `manage_bees action=grade` ignores storage, and the
  storage alert recomputes with a different default temperature (N7).
- `get_apiary_quality` omits `storageDays` and the projected `gradeAfterDays`,
  so an agent cannot see how close a lot is to the next grade band (previous
  M3, partially resolved).
- `manage_bees`'s description does not mention `storage`/`dry_storage` at all
  (N12).
- The taint alert's enabling tool `get_food_safety_status` does not show the
  storage grade (N20).

## Verdict

**Exposed and functional**, but the grade authority is split across readouts and
the storage action is not discoverable from the tool description.
