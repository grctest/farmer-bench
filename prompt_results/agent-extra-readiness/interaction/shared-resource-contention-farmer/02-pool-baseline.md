# Stage 2 — Pool baseline

## Question

Does `contractorPoolCrewDays` return the true currently available shared pool for the week, including prior bookings' drawdown?

## Intended contract (docs)

`lat.md/machinery-labor.md#Contractor capacity` (45–47): `bookContractor` "reserves crew days against `contractorPoolCrewDays`" and `contractorQuotedRateCents` quotes the job. The source header of `src/farmbench/engine/contractor-capacity.ts` (1–9) is stronger: crew capacity is a *physical pool*, seeded per run, drawn down as the window approaches, and never buyable with a higher offer. `lat.md/scheduler.md#Capacity` (25–29) warns that capacity must be derived from real resources and not invented from a different quantity.

## What works

- The pool is deterministic and reproducible at seed 1. Probe 2's pure recomputation gave `contractorPoolCrewDays('1','tiling',2) = 11`, `('1','combine_harvest',2) = 21`, `('1','tiling',4) = 13`, exactly matching the `poolCrewDays` reported by `get_contractor_market` (11 / 21 / 13). The seeded NPC `bookedCrewDays` is 0 in these shoulder weeks, so `remainingCapacityPct` starts at 100.
- The rate ceiling is live: `contractorQuotedRateCents` → `contractorRate` (`src/farmbench/engine/commercial-helpers.ts:8`) has production callers in `contractor-capacity.ts:157`, `machinery.ts:177`, and `markets.ts:726`.
- `get_contractor_market` is read-only and publishes `cancellationPct` and `contractorScore` alongside the eight-week quotes (probe 2, `cancellationPct: 0.25`, `contractorScore: 50`).

## What is broken or missing for an AI agent

- **`contractorPoolCrewDays` is not an available-pool function.** `src/farmbench/engine/contractor-capacity.ts#contractorPoolCrewDays:90-107` is a pure function of `(seed, service, weekIndex)` using a seeded `uniform` draw; it never reads `FarmState`, so it cannot reflect any booking. Drawdown is computed separately in `contractorAdjustedRemainingPct:327-340`, which the market tool never calls.
- **`get_contractor_market` publishes NPC-only occupancy as if it were the booked share.** `src/farmbench/tools/registry/machinery.ts#get_contractor_market:769-799` maps `contractorWeekQuote(...)` directly into `data.quotes`, and `contractorWeekQuote:229-256` sets `bookedCrewDays = pool × contractorBookedShare` (NPC demand only). After B1–B3 drew 1, 2, then 3 of the 11 tiling-W2 crew days, probe 2 still reported `bookedCrewDays: 0`, `remainingCapacityPct: 100`, `nextWeekWithCapacity: 0`. The MCP-facing quote therefore cannot change the agent's decision to rebook: it says "100% free" when only 72.73% is.
- **A second read tool repeats the same stale quote.** `src/farmbench/tools/registry/advanced-systems.ts#get_competitors:1682-1697` returns `contractorCapacity` from raw `contractorWeekQuote`, with `contractorSource: "seeded_regional_market"` when no NPC arena exists (probe 3). An agent cross-checking `get_contractor_market` against `get_competitors` gets the same misleading 100%.
- **The third quote tool is scoped to the current week only.** `get_machinery_status` (`machinery.ts:154-183`) applies `contractorAdjustedRemainingPct(quote, contractorContext(...))` but reports a single adjusted `remainingCapacityPct` for week 0, not for the future weeks an agent books. Probe 2's `machineryStatusCurrentWeek` stayed at 100 even while W2 was being drawn down, because there were no week-0 bookings.
- **`get_contractor_rate` is a caller-seeded calculator, not a state read.** `src/farmbench/tools/registry/markets.ts:718-739` takes `baseCents` and `remainingCapacityPct` straight from tool arguments; probe 3 returned `rateCents: 4813` for supplied `(3500, 50)`. It cannot tell the agent the real quoted rate for a week.

## Fix

1. Introduce one authoritative availability helper, e.g. `contractorWeekAvailability(state, seed, service, week)`, that combines `contractorPoolCrewDays`, NPC `contractorBookedShare`, and `contractorContext` drawdown, and have `get_contractor_market`, `get_machinery_status`, `get_competitors`, and `bookContractor` all call it.
2. Either remove `get_contractor_rate` or change it to derive `baseCents`/`remainingCapacityPct` from the seed and state week quote instead of trusting caller arguments, so it cannot be used to advertise a fake quote.
3. Rename or document `contractorPoolCrewDays` as *capacity*, not *availability*, in `lat.md/machinery-labor.md#Contractor capacity`, and state which helper is authoritative.

## Evidence citations

`src/farmbench/engine/contractor-capacity.ts#contractorPoolCrewDays:90-107`, `#contractorWeekQuote:229-256`, `#contractorBookedShare:115-136`, `#contractorAdjustedRemainingPct:327-340`; `src/farmbench/tools/registry/machinery.ts#get_contractor_market:763-802`, `#get_machinery_status:147-221`; `src/farmbench/tools/registry/advanced-systems.ts:1682-1697`; `src/farmbench/tools/registry/markets.ts:718-739`; `--seed 1` probe fields `baseline.purePool`, `afterB1.marketTilingW2`, `afterB1.pureAdjusted`, `marketAfterAll`, `probe3.getContractorRate`, `probe3.getCompetitors`.
