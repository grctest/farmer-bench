# Gaps C — Farming-life coverage missing from FarmBench

This folder proposes farm-management work an AI agent should be able to do (or delegate) that the current benchmark under-models or omits.

Source of truth for what exists today: `lat.md/` docs plus root `README.md` only. No `plans/`, `deferred/`, `gaps/`, or `src/` was consulted for this analysis, per the task brief. Links below therefore point at `lat.md` sections that a future implementation stage can extend, not at code.

Out of scope (explicit): farmer home life, and post-death succession/inheritance. `plan_succession` illness/retirement handling already in [[community-welfare#Succession]] is left alone.

## What FarmBench already covers well

- Full crop lifecycle: soil physics, GDD/phenology, stress yield, harvest grade/moisture, rotation memory — [[crops#Crop development]], [[crops#Yield and harvest]], [[crop-operations#Harvest losses and field history]].
- Livestock depth: herd/cohort/individual, breeding/genetics, disease/SEIR, nutrition/rations, dairy lactation/SCC, apiary — [[livestock#Herds]], [[livestock-systems#Genetics and breeding]], [[livestock-systems#Disease and health]], [[livestock#Dairy and processing]], [[livestock#Apiary]].
- Work execution: work orders, capacity, carry-over, spray labels, zone commits — [[scheduler#Work orders]], [[scheduler#Capacity]], [[compliance-trade#Application label checks]].
- Money and risk: double-entry ledger, Night settlement order, credit/covenants, tax, insurance (RMA), FSA programs, markets/forwards/options — [[finance#Ledger]], [[finance-night#Lifecycle and household]], [[information-programs#Insurance]], [[information-programs#Programs]], [[events-markets#Markets and prices]].
- People and machines: hiring/morale/training, worker performance/coaching, foreman hierarchy, machinery wear/fuel/repair/auction, contractor capacity — [[machinery-labor#Labor]], [[machinery-labor#Hiring, morale, and comp]], [[scheduler#Supervisor hierarchy]], [[machinery-labor#Machinery wear]].
- Land and infra: parcels/leases, tile, water rights, irrigation, fences/barns/bins/wells, power, security — [[land-water#Parcels and ownership]], [[land-water#Farm utilities]], [[land-water#Farm security]].
- Observation/discipline: phase clock, observations, memory, logbook, verification, farm plan/variance — [[simulation#Phase clock]], [[tools#Observations]], [[agent-memory#Memory sections]], [[compliance-trade#Records and logbooks]], [[runner-scripts#Whole-farm planning and budgeting]].

## Where the gaps are

Each file below is one implementable workstream. All stay inside "AI agentic farming assistance": things the farmer does, or tells workers/contractors/vets/dealers to do.

| File | Gap |
|---|---|
| `01-chore-roster.md` | Twice-daily chores, milking shifts, night/lambing checks, weekend/on-call cover |
| `02-feed-forage-manure.md` | Forage budgeting, hay/silage making, TMR discipline, lagoon/storage levels, spreading windows |
| `03-herd-health-repro.md` | Vet calendar, heat detection, semen cold chain, quarantine/visitors, mortality method choice, weighing/handling |
| `04-fieldwork-execution.md` | Sprayer hygiene/tank-mix/nozzles, combine + cart + truck choreography, custom crews, straw/stover |
| `05-water-irrigation-frost.md` | Pivot/chemigation ops, canal ordering, frost protection, storm-evasion harvest, livestock water |
| `06-fleet-farmyard.md` | PM shop, parts inventory, buildings/ventilation, roads/snow, fuel compliance, DOT logs, bin monitoring |
| `07-crew-delegation.md` | Surge planning, H-2A housing, timekeeping, training, morning huddle, re-tasking, verify loop |
| `08-business-marketing-records.md` | Enterprise budgets, cash-flow forecast, landlord negotiation, basis/hedge timing, direct-market routes, inspection prep |

## How to read each gap doc

Each doc follows the same shape:

1. `What's covered today` — with `[[lat.md]]` backlinks.
2. `Missing farmer/worker tasks` — concrete verbs an agent should execute or delegate.
3. `Animal/crop care at stake` — why it matters biologically or economically.
4. `Implementation sketch` — seams, tools, scheduler/Night hooks, ledger/scoring effects, and which existing `lat.md` sections accelerate it.
5. `Agent test` — what a benchmark task would look like.

No `lat.md/` changes are proposed here. These are proposals for future stages; per repo guidance, proposals stay out of `lat.md/` until they describe implemented state.
