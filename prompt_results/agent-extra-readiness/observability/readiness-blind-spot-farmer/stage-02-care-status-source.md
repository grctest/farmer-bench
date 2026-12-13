# Stage 2 - Care status source

## Contract

`lat.md/community-welfare.md#Animal care`: `careStatus` penalizes feed gaps
beyond 1 day, water gaps beyond 1 day, bedding older than 7 days, and a herd
with no ledger is not retroactively punished. The readiness view should carry
the exact due chore and day derived from this ledger.

## What works (source-verified)

`src/farmbench/engine/care.ts#careStatus` (lines 402-452) reads the persisted
care ledger through `daysSinceFed` (318), `daysSinceWater` (323),
`daysSinceBedding` (335), `penCleaningDueDays` (348), `daysSinceVet` (359) and
`daysSinceInspection` (364) and returns:

- `reasons`: `feed`, `water`, `bedding`, `pen_cleaning_due`, `vet`,
  `inspection`, plus `feed_reserve_empty` / `water_reserve_empty` when reserves
  are empty (widening only, lines 431-441);
- `neglected` and `healthPenaltyPerDay` from ledger-scoped penalties
  (406-430, 449);
- per-dimension `last*Days`, `hasLedger` and `herdId`.

`MAX_CARE_TASK_RECORDS = 20` (line 169) bounds each herd's ledger, and
`recordCareTask` (517-594) stamps the matching `last*` fields, so the source is
bounded and deterministic.

## What is broken or missing

- **R-01 (Medium):** the reason strings are not the care-task ids accepted by
  `husbandry_task`: `pen_cleaning_due` vs `pen_cleaning`, `feed_reserve_empty`
  vs `feed`, `water_reserve_empty` vs `water` (`care.ts:15-33,402-452`). No
  mapping is published in the observation.
- The `neglected` flag is ledger-scoped only: a herd with no ledger and empty
  reserves is listed (reserve reasons) but `neglected: false`, which can read as
  "not urgent" even though it is starving. The doc says this is deliberate, but
  the readiness row does not distinguish "no ledger" from "healthy"
  (`hasLedger` is not projected).
- `penCleaningDueDays` has no entry in `CARE_DUE_INTERVAL_DAYS`
  (`observe.ts:3167-3173`), so its due day collapses to "now" in
  `herdCareWithDueDay` (3192-3197).

## Evidence

| Claim | Source |
| --- | --- |
| Status computation | `care.ts:318-452` |
| Reason strings | `care.ts:402-452` |
| Accepted task ids | `care.ts:15-33`; `tools/registry/animal-care.ts:344` |
| Bounded ledger | `care.ts:169,517-594` |
| Due-day intervals | `observe.ts:3167-3226` |

Runtime care status in a seeded season: **not re-probed**.
