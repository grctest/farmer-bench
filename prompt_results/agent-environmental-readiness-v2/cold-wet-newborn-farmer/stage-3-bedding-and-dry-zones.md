# Stage 3 — Bedding and dry zones

**Verdict: Discipline mutates risk, but the status read disagrees.**

## Design intent

`lat.md/environmental-systems.md` and `lat.md/livestock-systems.md#Welfare and husbandry` expect bedding upkeep to change cold-wet risk state.

## What works

- [source-verified] `herdDiscipline` reads `beddingDry` from `clockOrdinal - lastBeddingOrdinal <= BEDDING_DRY_DAYS` (`livestock-husbandry.ts:531`) and charges cold-wet losses when false; `recordBedding` / husbandry actions mutate `care.lastBeddingDay`.

## What is broken or missing for the agent

- [source-verified] `get_herd_status` uses the 2-day literal (`foundation.ts:484,496`), so on day 5 it reports dry bedding while the nightly pass already applies cold-wet losses (H1).

## How to fix

- Replace both literals with `BEDDING_DRY_DAYS`; add a three-surface agreement test for a 5-day-old bed.

## Renewal (current source)

Stage is functionally live but the read disagrees: `herdDiscipline` and observation use `BEDDING_DRY_DAYS = 7` and bedding upkeep mutates `care.lastBeddingDay`, while `get_herd_status` still uses `<= 2` (`foundation.ts:487,499`) (F1).
