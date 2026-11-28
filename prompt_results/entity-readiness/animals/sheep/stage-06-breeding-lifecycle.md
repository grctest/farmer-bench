# Stage 6 — Breeding and lifecycle timing

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. Finding SH-03 (Low, brief drift).

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Ewe gate 240 d / BCS 2.5; gestation 147 d | `engine/livestock-breeding.ts:37-40` (`ewe`), `:48-72` | source-verified |
| Catalog `sheep.cycle` agrees (147 d); `doe` is 150 d | `catalog/data/animals/animals.json`, `engine/livestock-growth.ts:379/:391` | source-verified |
| Litter 1.5, birth 4 / wean 25 / market 55 / mature 80 kg, 150 d, FCR 5, replacement 0.2, lifespan 2190 | `catalog/data/animals/animals.json`, `engine/livestock-growth.ts:87-97` | source-verified |
| `advanceHerdGestation` persists across ticks/year | `engine/livestock-breeding.ts:233-262` | source-verified |
| `selectionIndex`/`inbreedingCoefficient` make ram choice consequential | `engine/livestock-genetics.ts:237/:258` | source-verified |

## Full trace

- **Public tool/schema:** breeding work order (`breeding` status/species), `get_livestock_guide` publishes gestation/ration/growth.
- **Registration/availability:** breeding tools require an owned, eligible herd; `breedingReady` gate (`livestock-breeding.ts:48`).
- **Handler:** `advanceHerdGestation` (`:233`) accumulates `daysBred` and calves at `>=147` for ewes; `shouldDryOff` used only for dairy (`:257`).
- **Engine mutation:** `breeding.status`, `daysBred`, gestation state, litter on calving; genetics merit via `selectionIndex`.
- **Scheduler/Night:** reproduction advanced at night by `advanceReproductionNight` (`engine/advanced-reproduction.ts:214`) and `advanceHerdForTick` (`livestock-tick.ts:598-602`); dead helper `advanceReproduction` (`livestock-growth.ts:402`) has **no live callers**.
- **Persisted state/invariants:** breeding status, `daysBred`, gestation; bounded by `state/invariants.ts:104`.
- **Observation/alert:** gestation-days-remaining alert `engine/observe-alerts.ts:1345-1347`.
- **Ledger/NAV:** offspring add head/value; no separate cash post at breeding.
- **Exact symbols:** `BREEDING_WINDOWS` `livestock-breeding.ts:36`; `advanceHerdGestation` `:233`; `selectionIndex` `livestock-genetics.ts:237`; `inbreedingCoefficient` `:258`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Age/BCS gate live (pass). 147-day engine/catalog agreement (pass); brief's "150" matches `doe`, not sheep (SH-03). 147 d < 365 d horizon → lambing in a later tick, state survives year boundary (source-derived arithmetic, no runtime claim). Too-early gate refuses; too-late misses window.
