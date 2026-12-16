# Stage 1 - Exposed

**Gate:** exactly one registry entry; correct phase/domain; provider-visible; schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| `operator` is the default role | `const role = stringArg(input, 'role') || 'operator'` (`src/farmbench/tools/registry/labor.ts:342`) | source-verified |
| Valid role set | operator, field, livestock, logistics, foreman (`labor.ts:343-347`) | source-verified |
| Wage band key mismatch | labour catalog band is keyed `machinery` 1800-3200 (`src/farmbench/catalog/data/labour/labour.json`), while the role string is `operator` | source-verified |
| Band is read by skill, not role | `const bands = context?.catalog?.labour?.wage_bands` then matched to the hire's skill (`labor.ts:434-480`) | source-verified |
| Single hire entry | one `hire_worker` entry in `laborToolEntries` | source-verified |

## Trace

- Public tool/action: `hire_worker` (default role).
- Registry entry: `laborToolEntries`.
- Schema: role, skill, hourlyWageCents/hourly_wage_cents, shiftHours/shift_hours, index, seasonPhase.
- Availability predicate: labor domain.
- Handler: hire handler.
- Engine mutation: appends `WorkerState` through `hireWorker` (`src/farmbench/engine/labour-management.ts:22-27`).
- Scheduler/Night caller: `createLaborSystem`.
- Persisted state/invariants: `labour.workers`.
- Observation/alert: `get_hire_market`, `get_worker_performance`.
- Ledger/NAV settlement: hiring cost at hire; wages at Night.
- Exact source symbols: `hire_worker`, `hireWorker`, `hireMarketCandidate`.
- Evidence class: source-verified.

## Assessment

Pass: the role defaults to `operator` and the band is resolved by skill, so the `machinery`/`operator` naming mismatch is cosmetic but real - it means an agent searching the catalog for an `operator` wage band finds nothing (recorded as OPE-A1, Low).
