# 3. Bedding and dry zones

Scope: `herdDiscipline`, bedding upkeep and whether it mutates risk state.

## What works

- **The bedding action is reachable and recorded.**
  `husbandry_task task=bedding` (`src/farmbench/tools/registry/animal-care.ts`)
  passes `CARE_TASK_SPECS.bedding` (0.5 h, 0c, +0.5 health) and calls
  `recordCareTask(..., 'bedding', clock)`, which stamps
  `care.lastBeddingYearIndex` / `care.lastBeddingDay`. A dispatcher probe on
  `--seed 1` returned `OK` and the state afterwards carried
  `lastBeddingYearIndex: 0, lastBeddingDay: 1` (runtime-probed).
- **`manage_litter` also refreshes bedding.** The poultry chore
  `perform_species_chore chore=manage_litter` raises `litterConditionPct` by 20
  and records the same `bedding` care task
  (`src/farmbench/engine/species-husbandry.ts`).
- **The tick reads the ledger through one authority.**
  `beddingAgeDays` (line 787) uses an absolute ordinal
  `clockOrdinal - (yearIndex*365 + day)`; `beddingDryFor` (line 778) returns
  `age !== null && age <= BEDDING_DRY_DAYS` with `BEDDING_DRY_DAYS = 7`
  (`src/farmbench/engine/livestock-husbandry.ts`). A fresh refresh flips the
  assessment from wet (`wetFactor 1`) to dry (`wetFactor 0.4`) and drops the
  exposure score, which is visible in the `herdDiscipline` output.
  `winterBeddingShortfall` adds a 0.4-point health and 0.9 output debit for
  bedding-sensitive species (sheep, beef, dairy, layer) in freezing weather when
  the refresh is older than 7 days.
- **`careStatus` surfaces staleness.** `get_herd_status` returns
  `care.lastBeddingDays` and a `bedding` neglect reason once the age exceeds 7
  days (`src/farmbench/engine/care.ts#careStatus`).

## What is broken or missing for an AI agent

- **Three different "dry" definitions.** The Night tick uses
  `BEDDING_DRY_DAYS = 7`; the observation `newbornCare` block and the
  `newborn:cold_wet` alert use `clock.day - beddingDay <= 2`; the top-level
  `beddingDry` in `observe-views.ts` uses the 7-day window but computes it with
  `clock.day - beddingDay` rather than the absolute ordinal. Runtime evidence:
  - age 3 days: `get_observation` herd `beddingDry: true`,
    `newbornCare.beddingDry: false` on the same response;
  - `lastBeddingYearIndex: 0, lastBeddingDay: 360` and clock
    `yearIndex: 1, day: 5` (truly 10 days stale): the view returns
    `beddingDry: true`, `beddingStale: false`.
  This is the highest-impact orientation defect for the persona: the agent reads
  a protection signal that the settlement will not honour, and the New Year
  bug makes stale winter bedding look fresh.
- **Never-bedded herds are wet but not penalised.** `beddingAgeDays` returns
  null when no refresh is recorded; `beddingDryFor` then returns `false` (so
  `assessColdWetNewborn` uses `wetFactor 1`), but `winterBeddingShortfall`
  returns inactive on null (`age === null`) and `careStatus` adds no bedding
  neglect reason. So cold-wet treats "never bedded" as wet while the winter
  shortfall and care ledger treat it as no problem (source-verified).
- **Welfare ignores unset bedding.** `livestock-welfare.ts` only docks the
  bedding score for poultry once a refresh is recorded and older than 7 days;
  with a null age it scores 6/10 rather than stale.
- **The only way to learn bedding is dry is the care ledger.** The agent has no
  per-herd "bedding needs refresh" alert tied to the cold-wet forecast before
  the Night tick penalises; `keep bedding dry` is implied in the alert copy but
  not scheduled.

## How to fix it

- Delete the `<= 2`/`clock.day - beddingDay` duplicates. Export one helper pair
  from `livestock-husbandry.ts` (already there: `beddingAgeDays`,
  `beddingDryFor`) and use it in `observe-views.ts` and `observe-alerts.ts`,
  passing `clock.yearIndex * 365 + clock.day`.
- Decide and document the never-bedded policy; the cleanest is: treat a herd
  with no bedding record as stale for `winterBeddingShortfall` in freezing
  weather (or stamp a starting last-bedding day at herd purchase), so cold-wet,
  shortfall and `careStatus` agree.
- Add a `bedding` due alert when the forecast minimum is below 10 C and
  `beddingAgeDays > 7`, with `enablingTool: 'husbandry_task task=bedding'`.

## Evidence

- Source: `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline`,
  `#beddingDryFor`, `#beddingAgeDays`, `#winterBeddingShortfall`,
  `#BEDDING_DRY_DAYS`; `src/farmbench/engine/care.ts#careStatus`;
  `src/farmbench/engine/observe-views.ts` (newborn bedding block);
  `src/farmbench/engine/observe-alerts.ts` (`newborn:cold_wet` alert and
  `newbornCare` block); `src/farmbench/tools/registry/animal-care.ts`
  (`husbandry_task`); `lat.md/livestock.md`,
  `lat.md/nutrient-herd-detail.md`.
- Runtime: dispatcher probe of `husbandry_task task=bedding`; age-3 and
  year-boundary staged `get_observation` probes; `herdDiscipline` with and
  without a bedding stamp.

## Stage verdict

**Partial.** Bedding upkeep genuinely mutates the loss model, but the dry/stale
readouts disagree with the tick and with each other (including across New Year),
so an agent cannot reliably see whether its protection is in force.
