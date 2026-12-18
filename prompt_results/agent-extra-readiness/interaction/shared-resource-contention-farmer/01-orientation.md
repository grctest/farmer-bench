# Stage 1 — Orientation

**Question:** Before the agent reserves capacity, do observation tools surface the shared crew-day pool, the booked share, the weekly quote, the cancellation penalty, and the enabling booking tool?

**Persona note:** An agent playing a fixed-seed (`--seed 1`) season reads its Morning/Evening status and the contractor market before calling any booking tool. No live model was invoked; all conclusions are from source.

## Design intent

- `lat.md/machinery-labor.md#Contractor capacity` (lines 77–87): every published market field is agent-visible through the Morning briefing; the pool is physical and price cannot create crews; the 25% cancellation term is published.
- `lat.md/scheduler.md#Capacity` (43–55): capacity is state-derived and reported by `get_action_capacity`; caller attestations never open capacity.
- `lat.md/compliance-trade.md#Specialty contracts and identity preservation` (71–77) does **not** describe contractor bookings — it prices IP/malting *crop* contracts. It supplies no crew-day or cancellation guarantee for this lens; treat it as background only.

## What works

- **Primary market readout is rich and live.** `get_contractor_market` (`src/farmbench/tools/registry/machinery.ts#get_contractor_market`, lines 1946–1981) publishes, for 8 weeks × 9 services: `poolCrewDays`, `bookedCrewDays` (including this farm's own drawdown), `seededBookedCrewDays`, `remainingCapacityPct`, `availableCrewDays`, `quotedRateCents` / `quotedRateCentsPerAcre`, `index`, `nextWeekWithCapacity`, plus `contractorScore` and `cancellationPct`. Source: `contractorMarketView` (`machinery.ts:448–498`), which applies `contractorAdjustedRemainingPct(quote, contractorContext(...))` at 463–466.
- **One market view, two tools.** `get_machinery_status` calls the same `contractorMarketView` (`machinery.ts:659`), so the two readouts cannot disagree.
- **Observation block surfaces the pool and enabling tools.** `src/farmbench/engine/observe-views.ts` (5736–5820) publishes `contractor.bookings` (each with `cancellationPenaltyCents` at 5493), per-service quote strips with `bookedCrewDays`/`availableCrewDays` (5518–5539), `contractorScore`, `contractorAllocationFactor`, `bookingsRemainingCapacityPct`, and `nextAction` hints including `hire_contractor` (5751, 5774, 5782, 5790, 5798, 5806).
- **Refusals name the next tool.** `observe-alerts.ts:2909–2970` emits notices that name `cancel_contractor_booking`, `hire_contractor`, and `manage_forage` with the forfeiture amount.
- **Booking tool advertises its own contract.** `hireContractorToolEntry` description (`hire-contractor.ts:207–208`) lists all nine services, the whole-acre rule, the 25% term, and the enabling tools for recorded-only services.
- **Read/write wiring is live.** `tools/registry.ts:189` spreads `machineryToolEntries` (`machinery.ts:634–2042`); tool codes registered at `tools/tool-codes.ts:96–97`.

**Live caller chain (observation):**
`registry.ts:189` → `machineryToolEntries` (`machinery.ts:634`) → `get_contractor_market` (`machinery.ts:1949`) → `contractorMarketView` (`machinery.ts:448`) → `contractorWeekQuote` (`contractor-capacity.ts:323`) → `contractorPoolCrewDays` (`contractor-capacity.ts:142`) and `contractorContext` (`hire-contractor.ts:144`) → `bookedCrewDaysForWeek` (`hire-contractor.ts:113`).

## What is broken or missing for the agent

- **F5 — `crewPoolStatus` shows only NPC booked share.** `src/farmbench/engine/workforce.ts#crewPoolStatus` (1239–1273) builds each row from a bare `contractorWeekQuote` (1243) without `contractorContext`, so its `bookedCrewDays` and `remainingCapacityPct` omit the farm's own bookings. It is published as `crewPool` by `get_labor_status` (`tools/registry/labor.ts:2122`). An agent that orients from the labour readout sees stale availability, while the same data in `get_contractor_market` is correct. See `findings-and-fixes.md#F5`.
- **F3 — the publicly exported pool helper is raw supply, not availability.** `contractorPoolCrewDays` (`contractor-capacity.ts:142–163`) is re-exported in `public/engine.ts:391` and `api-manifest.json:436`; its only live caller is `contractorWeekQuote` (329), so an agent calling it directly sees the seeded pool with no drawdown. See `findings-and-fixes.md#F3`.
- **Reachability caveat (not a defect):** `hire_contractor` is gated by `externalLaborAllowed` (`hire-contractor.ts:206`; `labour-management.ts:148–150` defaults to allowed; `registry.ts:1071–1073` and `dispatcher.ts:1196` hide the tool when `runConfig.allowExternalLabor === false`). Documented at `lat.md/tool-catalog.md:90`. In a standard `--seed 1` run the tool is present.

## How to fix

- F5: pass `contractorContext(state, service, weekIndex)` into the quote in `crewPoolStatus` and publish `availableCrewDays` alongside `bookedCrewDays`.
- F3: publish a state-aware wrapper (`contractorAvailableCrewDays(state, service, week)`) in the public API, or document `contractorPoolCrewDays` as raw seeded supply that must not be used for booking decisions.
