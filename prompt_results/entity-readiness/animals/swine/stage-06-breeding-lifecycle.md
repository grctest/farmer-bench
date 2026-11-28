# Stage 6 — Breeding and lifecycle timing

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. Findings SW-03 (Low), SW-05 (Medium).

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Sow gate 240 d / BCS 2.5; gestation 114 d | `engine/livestock-breeding.ts:40`, `:48-72` | source-verified |
| Catalog `animals.json:101` also 114 d (no 115 drift) | `catalog/data/animals/animals.json` | source-verified |
| 10-piglet litter, 160-day interval, 0.4 replacement, 900-day lifespan | `catalog/data/animals/animals.json`, `engine/livestock-growth.ts:75-86` | source-verified |
| `advanceReproductionNight` is live authority; `advanceReproduction` dead | `advanced-reproduction.ts:214`, `livestock-growth.ts:402` (no callers) | source-verified |
| `COLOSTRUM_WINDOW_DAYS` affects survival; growth curve drives 7→140 kg | `livestock-nutrition.ts`, `livestock-growth.ts:75-86` | source-verified |

## Full trace

- **Public tool/schema:** breeding work order; `get_livestock_guide` publishes breeding/gestation.
- **Registration/availability:** `breedingReady` gate (`livestock-breeding.ts:48`) requires age/condition.
- **Handler:** `advanceHerdGestation` (`:233`) calves at 114 d; reproduction Night pass `advanceReproductionNight` (`advanced-reproduction.ts:214`).
- **Engine mutation:** breeding status, daysBred, litter, farrowing interval, replacement; dead helper not invoked.
- **Scheduler/Night:** Night reproduction via `labor-system.ts:690` caller of `advanceReproductionNight`.
- **Persisted state/invariants:** breeding/gestation state; `state/invariants.ts:104`.
- **Observation/alert:** gestation-days-remaining (`observe-alerts.ts:1345-1347`).
- **Ledger/NAV:** piglets add head/value; no cash post at breeding.
- **Exact symbols:** `BREEDING_WINDOWS` `livestock-breeding.ts:36/:40`; `advanceReproductionNight` `advanced-reproduction.ts:214`; `weightAtAgeKg` `livestock-growth.ts:153`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Age/BCS gate enforced (pass). 114 vs 115 is stale brief, no engine drift (SW-03). Too-early refused/smaller litter (pass at source); too-late forfeits interval (pass). Wean gate figure drift (SW-05). 114+160 d fit 365-day horizon (source arithmetic).
