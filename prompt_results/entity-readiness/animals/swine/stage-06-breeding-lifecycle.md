# Stage 6 — Breeding and lifecycle timing

**Verdict: Mostly functional.** 240 d/BCS 2.5 gate, 114-d gestation, 10-piglet litter and 160-d interval are live; catalog agrees with engine. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `BREEDING_WINDOWS.sow` = 240 d, BCS 2.5, **114** d | `src/farmbench/engine/livestock-breeding.ts:36-41` | source-verified |
| Catalog `swine.cycle = "114 d gestation"` | `src/farmbench/catalog/data/animals/animals.json:101` | source-verified |
| `REPRODUCTION_CURVES.sow`: 114 d, litter 10, interval 160 | `src/farmbench/engine/livestock-growth.ts:384-389` | source-verified |
| Growth 1.5→7→140 kg, 120 d, FCR 3, repl 0.4, lifespan 900 | `livestock-growth.ts:75-86` | source-verified |
| Live Night authority is `advanceReproductionNight` | `src/farmbench/engine/advanced-reproduction.ts:214`; caller `engine/labor-system.ts:690` | source-verified |
| `advanceReproduction` in growth module has no live callers | `livestock-growth.ts:402` (definition only) | source-verified |

## Full trace

- **Public tool / exact schema.** Breeding work order sets `breeding.status='bred'`; `daysBred` is bounded, `ageDays`/`adult`/`sows` caller flags are ignored (`registry-livestock-sales.ts:1507-1519`).
- **Registration / availability.** Provider-visible husbandry tools.
- **Handler / engine mutation.** `advanceHerdGestation` adds `floor(accumulator+10)` head at term and sets `lastFarrowingYearIndex/Day` for swine (`livestock-breeding.ts:295-307`); sow EPDs affect growth via `sireEpdHerdProjection` (`livestock-cohorts.ts:1149`).
- **Scheduler/Night caller.** Night-only; `advanceReproductionNight` is the separate live reproduction Night authority for advanced systems.
- **Persisted state + invariants.** `breeding`, `litterAccumulator`, `lastFarrowing*`; invariants bound days/head.
- **Observation / alert.** Herd status publishes breeding/farrowing timing.
- **Ledger / NAV.** Added piglets raise herd value basis.
- **Exact source symbols.** `BREEDING_WINDOWS` `livestock-breeding.ts:36`; `REPRODUCTION_CURVES` `livestock-growth.ts:370`; `advanceReproductionNight` `advanced-reproduction.ts:214`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- 114 vs 115: both current catalog and engine say 114 → **no drift**; brief's 115 is stale (SW-03, Low).
- Too early refused by `breedingReady` (`livestock-breeding.ts:44-58`); too late forfeits the 160-day interval (source arithmetic; no runtime proof).
- `COLOSTRUM_WINDOW_DAYS=2` affects piglet survival in colostrum evaluation (`livestock-nutrition.ts:440-474`).
- Do **not** attribute reproduction to `advanceReproduction` (dead helper) — confirmed.
