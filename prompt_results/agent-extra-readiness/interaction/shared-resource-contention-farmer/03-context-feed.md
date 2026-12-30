# 03 — Context feed

**Question.** Does `contractorContext` accumulate the farm's prior bookings' drawdown and
feed it into `bookContractor` on the live tool path?

## What works

- `contractorContext` (`src/farmbench/tools/registry/machinery/hire-contractor.ts:166`)
  returns three fields the gate needs:
  - `bookedCrewDays: bookedCrewDaysForWeek(state, service, weekIndex, yearIndex)`;
  - `contractorScore` from persisted reputation (`getCounterpartyReputation(state, 'contractor').score`);
  - `npcBookedSharePct` from `npcContractorSharePct(state.competitors, state.contractorCapacityPct ?? 100)`.
- `bookedCrewDaysForWeek` (`hire-contractor.ts:119`) accumulates:
  - every `contractor_booking` scheduled item for the service/year whose
    `contractorSpec.startDay..endDay` overlaps the week, spreading `quantity` evenly over the
    weeks it spans;
  - immediate-hire crew-day markers (`hire_contractor_crew:${year}:${week}:${service}`);
  - accepted custom-job crew-day markers (`custom_job_crew:${year}:${week}:${service}`).
  So `contractorContext` is genuinely state-derived and year- and week-scoped.
- The live tool paths pass `contractorContext` into `bookContractor`
  (`hire-contractor.ts:642` for the future-window path, `:840` for the immediate path) and
  into the `contractorAvailableCrewDays` pre-check for each week of a multi-week window
  (`:603-631`). Market/read tools call it too (`machinery.ts:463,474`, `markets.ts:423`,
  `advanced-systems.ts:3188`).
- Probe evidence: after a 4-crew-day immediate hire, `get_contractor_market` shows
  `bookedCrewDays: 8` (seeded 4 + own 4) and `availableCrewDays: 8`, and after two weekly
  bookings of 4 crew-days each the market shows `bookedCrewDays: 16` and `availableCrewDays: 4`
  (`probe-01`, `probe-02`). The drawdown accumulates exactly.

## What is broken or missing for an AI agent

1. **`bookContractor` drops the NPC share from the context it is handed.** The callers spread
   `contractorContext(...)` (including `npcBookedSharePct`) into `bookContractor`, but
   `bookContractor`'s options type (`contractor-capacity.ts:382-392`) does not declare
   `npcBookedSharePct`, and its internal `contextForWeek` (`:408-413`) copies only
   `bookedCrewDays` and `contractorScore`. The value is silently discarded.
   Probe: with `availableCrewDays: 6` published for `tiling` week 0 under a 54.55% NPC share,
   a direct `bookContractor({ crewDays: 8, npcBookedSharePct: 54.55 })` returns
   `ok: true` (`probe-01`, `pureBookContractorContext`).
   The `hire_contractor` path masks this because its per-week pre-check calls
   `contractorAvailableCrewDays` with the full `contractorContext`; but
   `src/farmbench/engine/custom-job-market.ts:237` calls `bookContractor` directly without
   any NPC context, so the custom-job path does not respect the shared arena allocation.
2. **The observation's context excludes the markers it should accumulate.** The briefing
   quote strips and `get_shared_market` recompute `bookedCrewDays` from
   `state.scheduled` themselves instead of calling `bookedCrewDaysForWeek`
   (`observe-views.ts:8089-8145`, `foundation.ts:1005-1016`). Immediate hires and custom-job
   markers are invisible, so the context feed is only live on the gate/market path.
3. **Multi-week windows are double-counted against the first week inside `bookContractor`.**
   The tool pre-check tests the per-week share (`neededCrewDays = crewDays / weekCount`), but
   then calls `bookContractor` with the full `crewDays` for `startWeek`
   (`hire-contractor.ts:633-645`). With the NPC share ignored, a window can pass both checks
   in ways that will not match the per-week rule if the dropped field is restored. This is a
   latent defect in the same context contract.

## How to fix

- Add `readonly npcBookedSharePct?: number` to `bookContractor`'s options type and carry it
  into `contextForWeek` (or, cleaner, pass the whole `ContractorCapacityContext` through a
  `contextForWeek` callback as `contractorAvailableCrewDays` already supports).
- In `custom-job-market.ts:237`, build the context with `npcContractorSharePct` and
  `contractorContext` so custom jobs draw the same shared arena share as hires.
- Make `bookedCrewDaysForWeek` the single drawdown reader for observation and
  `get_shared_market`, and pass the per-week `neededCrewDays` (not the window total) to
  `bookContractor` for each week of a window.
- Add a unit test that `bookContractor` rejects when `npcBookedSharePct` reduces
  `contractorAvailableCrewDays` below the requested crew-days.
