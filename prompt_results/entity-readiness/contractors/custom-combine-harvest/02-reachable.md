# Stage 2 - Reachable

**Gate:** `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Seeded pool | `BASE_POOL_CREW_DAYS['combine_harvest'] = 24`, varied 0.85-1.15 by `contractorPoolCrewDays` (`contractor-capacity.ts`) | source-verified |
| Peak and spread | `PEAK_WEEK['combine_harvest'] = 30`, `SEASON_SPREAD_WEEKS = 3` | source-verified |
| Quote surface | `contractorWeekQuote` plus the 8-week scan in `nextAvailableWeekForService` (`hire-contractor.ts:180-210`) | source-verified |

## Trace

- Tool: `hire_contractor` quote
- Handler: `contractorContext`, `contractorWeekQuote`
- Symbols: `BASE_POOL_CREW_DAYS`, `PEAK_WEEK`, `contractorPoolCrewDays`
- Class: source-verified

## Assessment

Pass: capacity is a seeded physical pool per service, not a vendor with unlimited supply.
