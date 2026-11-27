# Stage 6 — Breeding and lifecycle timing

**Verdict: Mostly functional.** 147-day gate, 1.5 litter accumulator, 240-day/BCS-2.5 gate and ram EPD are live; "150 days" in the brief is `doe`, not `ewe`. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `BREEDING_WINDOWS.ewe` = 240 d, BCS 2.5, **147** d gestation | `src/farmbench/engine/livestock-breeding.ts:36-41` | source-verified |
| Catalog `sheep` cycle = `147 d gestation` (agrees with engine) | `src/farmbench/catalog/data/animals/animals.json:83` | source-verified |
| `REPRODUCTION_CURVES.ewe` = 147 d, litter 1.5 | `src/farmbench/engine/livestock-growth.ts:378-383` | source-verified |
| `advanceHerdGestation` uses `BREEDING_WINDOWS` via `advanceGestation` | `livestock-breeding.ts:233-310`, `:61-79` | source-verified |
| Fractional litter accumulator survives breed/rebreed | `livestock-breeding.ts:285-307` | source-verified |
| Ram EPD changes days-to-market and NAV basis | `src/farmbench/engine/livestock-cohorts.ts:1149-1184` | source-verified |
| `selectionIndex`/`inbreedingCoefficient` live in genetics resolution | `src/farmbench/engine/livestock-genetics.ts:237`, `:258`, `:325-350` | source-verified |
| Growth curve 4/25/55/80 kg, 150 d, FCR 5, repl 0.2, 2190 d | `livestock-growth.ts:87-98` | source-verified |

## Full trace

- **Public tool / exact schema.** Breeding work order sets `herd.breeding = {status:'bred', species:'ewe', daysBred}` through livestock husbandry tools; caller cannot set daysBred to skip gestation (`registry-livestock-sales.ts:1507-1511` records `daysBred` only as a bounded contract value, with ignored age/bred flags at `:1512-1519`).
- **Registration / availability.** Breeding tools provider-visible in husbandry domain once a herd exists.
- **Handler / engine mutation.** `advanceHerdGestation` increments `daysBred` each night; at term adds `floor(accumulator + 1.5)` head, resets breeding to open, stores remainder; gestation loss is seeded from persisted condition/health/disease (`gestationLossProbability` `:317-326`).
- **Scheduler/Night caller.** Night phase only (`:253`); year-boundary safe because `daysBred` and accumulator persist on the herd.
- **Persisted state + invariants.** `herd.breeding`, `litterAccumulator`, `lastFarrowing*`; invariants bound days/head.
- **Observation / alert.** Breeding status and gestation age published in herd reads/observation.
- **Ledger / NAV settlement.** Added head raises herd value basis; ram EPD multiplier changes `valueCents` (`sireEpdHerdProjection`).
- **Exact source symbols.** `BREEDING_WINDOWS` `livestock-breeding.ts:36`; `advanceHerdGestation` `:233`; `REPRODUCTION_CURVES` `livestock-growth.ts:370`; `sireEpdHerdProjection` `livestock-cohorts.ts:1149`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- **147 vs 150:** engine and catalog both 147; `doe` is 150. No current engine/catalog drift — SH-03 records the brief's stale 150 claim (Low).
- **Too early:** `breedingReady` refuses `status!=='open'`, age<240 or BCS<2.5 (`livestock-breeding.ts:44-58`). Pass.
- **Too late / across year:** 147 days < 365; accumulator carries fractional litters across boundaries. Pass (source arithmetic).
- **'sire-sheep-001' EPD** exists in `catalog/data/genetics/genetics.json:60-75` and reaches `selectionIndex` via `resolveCalvingGenetics`; no separate `advanceReproduction` caller (that helper at `livestock-growth.ts:402` is dead; live Night authority for reproduction is `advanceReproductionNight` in `advanced-reproduction.ts:214` called by `labor-system.ts:690`).
