# Gate 5 — Persistent

Verdict: **Partial**.

| Trace field | Value |
|---|---|
| Persisted state | `poultryCycle.batches[].phase/placementDay/birdCount`, `HerdState.daysSinceBirth`, `avgWeightKg`, `speciesDetail`, `conditionScore`, `healthPct`, `disease.quarantined`, treatments/withdrawal, disposal clocks. |
| Age clock | Night keeps herd age aligned to the oldest placed broiler cohort from the persisted placement date (poultry.ts:687-717). **source-verified** |
| Phase transition | rearing→finish at `BROILER_GROWOUT_DAYS` 63 (:653-662). |
| Year boundary | age uses `yearIndex*365+day`; no reset observed in read code. Full rollover **not re-probed**. |
| Disposal clock | `disposalCompoundedMovementIds` single-writer set documented (`lat.md/livestock-systems.md:79`). **committed-artifact** |
| Evidence class | **source-verified** for age/phase; **not verified** for rollover persistence. |
