# Stage 4 — Bedding

**Verdict: Multiplier real; dry-window definition split.**

## Design intent

`lat.md/livestock-systems.md#Welfare and husbandry` expects bedding allocation and dry bedding to reduce cold-wet losses.

## What works

- [source-verified] `WINTER_BEDDING_MULTIPLIER` and `dailyBeddingKg` are applied in `winterRationForHousing` (`grazing.ts:486-487`); `herdDiscipline` uses `BEDDING_DRY_DAYS = 7` (`livestock-husbandry.ts:531,661`) and observation matches (`observe-views.ts:1933-1937`).

## What is broken or missing for the agent

- [source-verified] `get_herd_status` uses a 2-day window (`foundation.ts:484,496`), so it can report dry bedding while `herdDiscipline` already charges cold-wet losses on day 5 (M3).

## How to fix

- Import `BEDDING_DRY_DAYS` in `foundation.ts` and add a three-surface agreement test for a 5-day-old bed.

## Renewal (current source)

Stage is functionally live but inconsistent: `WINTER_BEDDING_MULTIPLIER`/`dailyBeddingKg` (`grazing.ts`) and `herdDiscipline`/observation use `BEDDING_DRY_DAYS = 7`, while `get_herd_status` still uses `<= 2` (`foundation.ts:487,499`) (F2).
