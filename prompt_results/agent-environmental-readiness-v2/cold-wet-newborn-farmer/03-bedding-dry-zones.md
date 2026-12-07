# Stage 3 — Bedding and dry zones

Does `herdDiscipline` enforce bedding upkeep, and does it mutate risk state?

## What works

- `beddingDryFor` (`src/farmbench/engine/livestock-husbandry.ts:786-792`) and `beddingAgeDays` (`:795-804`) read the persisted care record with a year-aware ordinal and the shared `BEDDING_DRY_DAYS = 7` (`:704`).
- `herdDiscipline` passes the dry flag into `assessColdWetNewborn` (`:571-578`) and applies the winter bedding shortfall health/output debit (`:595-604`, helper `:807-828`).
- Bedding is consumed as real inventory (`src/farmbench/engine/livestock.ts:409-470`) and stale bedding also feeds mastitis/care penalties (`src/farmbench/engine/care.ts:461-467`).
- The returned discipline object carries `gainMultiplier`, `yieldMultiplier`, `mortalityRate`, `headLost` and `healthPenalty`, which the tick settles (`livestock-tick.ts:892-948`).

## What is broken or missing

- **Contradictory dry windows.** `observe-alerts.ts:1639-1641` uses `clock.day - beddingDay <= 2`, while husbandry, `observe-views.ts:2603-2606` and `care.ts` use 7 days. The agent can be told bedding is wet by the alert while the settlement path treats it as dry.
- **Year-boundary arithmetic.** `observe-views.ts:2601-2602` and `observe-alerts.ts:1639-1641` subtract `beddingDay` from `clock.day` without `yearIndex`; December bedding reads as a huge or negative age in January. `beddingAgeDays` does this correctly.
- **Never-bedded herds.** `beddingAgeDays` returns `null` when no record exists, and `winterBeddingShortfall` then skips the penalty (`livestock-husbandry.ts:819`); no bedding is treated as better than stale bedding.
- Bedding is allocated at herd level, so a newborn pen can be starved by adult draw from the same inventory.

## Evidence

- `src/farmbench/engine/livestock-husbandry.ts:704`, `:786`, `:807`
- `src/farmbench/engine/observe-views.ts:2600`
- `src/farmbench/engine/observe-alerts.ts:1639`
- `src/farmbench/engine/livestock.ts:409`
