# Stage 2 — Pool baseline

**Question:** Trace `contractorPoolCrewDays`; does it reflect the true *currently available* shared pool for the week?

## Design intent

`lat.md/machinery-labor.md#Contractor capacity` (81–87): `bookContractor` "reserves crew days against `contractorPoolCrewDays`"; the base pool is 24 combine / 40 spraying / 60 hauling / 12 tiling crew-days, varied 0.85–1.15 on a seeded weekly draw; NPC demand draws a bell curve around each service's peak week. The section explicitly says pools are **per service**, not one regional pool.

## What works

- **Deterministic per-(seed, service, week, year) supply.** `src/farmbench/engine/contractor-capacity.ts#contractorPoolCrewDays` (142–163) keys `uniform(seed, 'contractors', year*365 + week*7, rngPhaseCoordinate(..., service, week), 0)` and returns `max(1, round(base * (0.85 + 0.3*draw)))`. `BASE_POOL_CREW_DAYS` (110–120) gives each service its own base; `PEAK_WEEK` (94–104) and `SEASON_SPREAD_WEEKS = 3` (107) drive `contractorBookedShare` (171–196).
- **NPC share is folded into the market quote.** `contractorWeekQuote` (323–356) computes `bookedCrewDays = round(poolCrewDays * contractorBookedShare(...))` (335–337), `remainingCapacityPct` via `contractorRemainingCapacityPct` (199–210), the rate via `contractorQuotedRateCents` (213–218), and the regional index via `regionalContractorIndex` (227–234), rising toward the 2.5× ceiling (`commercial-helpers.ts#CONTRACTOR_RATE_CEILING_MULTIPLE`).
- **Authoritative availability exists and is used on the live tool path.** `contractorAdjustedRemainingPct` (445–458) folds in the agent's own `bookedCrewDays` and reputation; `contractorAvailableCrewDays` (464–477) takes the **minimum** of the reputation-adjusted floor and the physically-free floor, so standing cannot create crews. `get_contractor_market` and observation both call these (`machinery.ts:463–484`, `observe-views.ts:5524–5539`).

**Live caller chain (availability):**
`get_contractor_market` (`machinery.ts:1949`) → `contractorMarketView` (`machinery.ts:448`) → `contractorAdjustedRemainingPct` (`contractor-capacity.ts:445`) → `applyContractorBookings` (`contractor-capacity.ts:503`) and `reputationAdjustedContractorCapacityPct` (`contractor-capacity.ts:535`); availability floor via `contractorAvailableCrewDays` (`contractor-capacity.ts:464`).

## What is broken or missing for the agent

- **F3 — `contractorPoolCrewDays` is not the available pool.** It is a pure seeded-supply function; it has no knowledge of bookings. Its only live caller is `contractorWeekQuote:329`. It is nevertheless published to agents in `public/engine.ts:391` and `api-manifest.json:436`. An agent that treats this helper as "the current pool" will over-estimate availability after its own bookings. The true available figure is `contractorAvailableCrewDays(quote, context)` (464–477), which is **not** exported through the public barrel (the public exports `bookContractor`, `contractorWeekQuote`, `contractorPoolCrewDays`, `contractorBookedShare`, `contractorRemainingCapacityPct` — see `public/engine.ts:318–396`, `api-manifest.json:283–441`).
- **F4 — there is no single farm-wide shared pool.** Nine independent per-service pools mean two enterprises booking *different* services (e.g. custom combining on one field and custom spraying on another) never contend. `crewPoolStatus` publishes `configuration: 'split'` (`workforce.ts:1258–1264`), confirming the design. The prompt's premise of "a shared weekly crew-day pool" across enterprises is therefore not the implemented contract.
- **F1 (cross-reference) — the pool is only deducted for future/`bookOnly` bookings; immediate bookings never enter the drawdown that availability is computed from.** See `03-context-feed.md` and `findings-and-fixes.md#F1`.

## How to fix

- F3: export a state-aware availability helper through `public/engine.ts` / `api-manifest.json`, or rename/document `contractorPoolCrewDays` as `contractorSeededPoolCrewDays` with a note that live capacity comes from `get_contractor_market`.
- F4: either correct the benchmark/documentation wording to "one seeded weekly pool *per service*" (matching the deliberate design) or add a farm-wide `(year, week)` crew-day ceiling that every service draws from, and have `crewPoolStatus` report `configuration: 'shared'`.
- F1: make every successful booking path write a drawdown record (see `04-first-booking.md`).
