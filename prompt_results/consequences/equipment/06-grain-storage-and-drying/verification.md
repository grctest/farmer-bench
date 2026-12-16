# Verification - grain storage and drying

## Source-derived checks (performed)

- `equipment.json` has no dryer machine id; `drying.ts` constants:
  `PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR = 500`,
  `MAX_DRYER_BUSHELS_PER_CALL` derived, `MAX_DRYING_AIR_TEMP_C = 60`,
  `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD = 50`, `CO_STORAGE_CONTAGION_SHARE = 0.25`,
  `CO_STORAGE_ISOLATION_COST_CENTS = 500`.
- `storage-logistics.ts`: `BIN_PREP_FRESH_DAYS = 180`,
  `SILO_HEATING_LOSS_RATE_PER_DAY = 0.002`,
  `BIN_MOISTURE_SPREAD_LIMIT_PCT = 2`, `FAILED_BIN_SPOILAGE_STEP = 0.25`.
- `infrastructure-assets.ts`: `applyStorageExplosion`,
  `applyStorageCombustionNight`, `authorizeStorageEntry` are defined;
  `serviceDryer`/`dryerServiceAdjustedBatch` are defined but have no callers
  (verified across `src/`, `tests/`, `scripts/`).
- `bin-entry.ts#resolveBinEntrySafety`: safe-air default 21% and literal
  `crustedGrain: false`.

## Positive/negative scenarios (source-derived)

- N: store wet grain, skip drying -> mycotoxin index rises to sample grade.
- P: dry to safe moisture -> wet clock clears, grade recovers only by real quality.
- N: mix wet/dry beyond 2% -> both lots spoil.
- N: bin fails in a storm -> spoilage step on held lots; P: repair -> factor clears.
- N: dryer out of service -> `dry_batch` refused with no repair path (F-06-01).

## Replay / year-boundary assertions

- Prepared statement queue (`dryingBatches`) is canonical-omitted when absent
  and validated on restore; no day-365 reset of wet clocks, grade or failure flags.

## Explicit non-re-probed statement

Runtime not re-probed; no probe authorized. No tests, lint, typecheck,
`lat check`, full checks or providers were run. Verdicts are source-verified.
