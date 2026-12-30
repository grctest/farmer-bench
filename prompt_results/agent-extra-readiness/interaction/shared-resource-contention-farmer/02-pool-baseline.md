# 02 — Pool baseline

**Question.** Does `contractorPoolCrewDays` publish the true, currently available shared
weekly pool for the week?

## What works

- `contractorPoolCrewDays` (`src/farmbench/engine/contractor-capacity.ts:162`) is a pure,
  state-derived authority seeded on `seed`, service id, week index and year index
  (`uniform(seed, 'contractors', yearIndex * 365 + weekIndex * 7, ...)`); it cannot be
  raised by a caller rate, quote, or reputation value.
- It is the single upstream input to `contractorWeekQuote`
  (`src/farmbench/engine/contractor-capacity.ts:342`), which is the common source for
  `get_contractor_market`, `get_machinery_status`, `get_shared_market`, `crewPoolStatus`
  and the booking gate.
- Seed-1 verification: `contractorPoolCrewDays('1', 'till', 0, 0)` is `26`; the published
  `get_contractor_market` `poolCrewDays` is `26` (`probe-01`, `poolFormula` vs
  `baseline.market.poolCrewDays`).
- Pools are per service by design (documented in
  `lat.md/machinery-labor.md#Contractor capacity`): `plant` and `drill` do **not** share a
  pool (`BASE_POOL_CREW_DAYS` entries differ, seed draw keys on the service id), and
  `crewPoolStatus` publishes `configuration: 'split'` with the basis string. This is an
  intended split, not a duplicate pool.
- `contractorBookedShare` (`contractor-capacity.ts:~185`) seeds neighbouring-farm demand as a
  bell curve around `PEAK_WEEK` (`lat.md/machinery-labor.md#Contractor capacity`), so
  `seededBookedCrewDays` is deterministic and visible before the agent acts.

## What is broken or missing for an AI agent

1. **No single "available now" field in the raw quote.** `contractorWeekQuote` publishes
   `remainingCapacityPct` computed from seeded demand only; the actual bookable figure is
   `contractorAvailableCrewDays(quote, contractorContext(...))`. The briefings must not
   present the raw `remainingCapacityPct` next to an `availableCrewDays` from a different
   basis (see stage 1 finding 3).
2. **The raw pool is not the farm's bookable share.** In seed 1 the `till` week-0 pool is 26
   crew-days, but the NPC arena share (`npcContractorSharePct` = 54.55% from four competitors,
   `src/farmbench/engine/competitor-arena.ts:81`) plus the seeded 4 crew-days means the
   published bookable figure is 9. An agent that reads `poolCrewDays` as "mine to book" will
   overestimate by ~3×; the observation currently reinforces that mistake (22 shown).
3. **Year-scoped existence is exposed, but observation drops the year.** `contractorPoolCrewDays`
   is year-keyed (`yearIndex`), and `bookedCrewDaysForWeek` is year-keyed on
   `dueYearIndex`, but the observation booking row calls
   `contractorWeekQuote(seed, service, weekIndex)` without a year
   (`observe-views.ts:8124`), so a next-year booking is quoted against year 0's pool.

## How to fix

- Publish a single derived `bookableForFarmCrewDays` (or rename the display fields) on every
  quote surface, computed by `contractorAvailableCrewDays(quote, contractorContext(...))`,
  and keep `poolCrewDays` clearly labelled as the regional pool.
- Pass `yearIndex` into every `contractorWeekQuote` call in `observe-views.ts` (the market
  view already does).
- No change is needed to `contractorPoolCrewDays` itself; it is the authoritative raw pool.
