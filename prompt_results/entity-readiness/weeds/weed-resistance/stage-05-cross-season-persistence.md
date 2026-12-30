# Stage 5 — Cross-season persistence

Scope: verify the weed-tool ladder and resistance state persists across a tick, a phase and a
year boundary, and that a second season shows the carryover or resistance consequence of first
season choices.

## Evidence matrix

| Gate | Source symbol (file:line) | What current source does | Evidence class | Result |
|---|---|---|---|---|
| Seedbank advances every tick | `advanceWeedSeedbank` (`soil.ts:1263`) called from `agronomy.ts:1513` with `days: 1/4` | `escaped` → +0.06/day, idle → +0.01/day, cover → −0.05/day; clamped 0..1 | source-verified | pass |
| Seedbank written back | `agronomy.ts:1606` and `:1870` (zoned) | Persisted on the field each tick | source-verified | pass |
| Carryover decays every tick | `decayHerbicideCarryover` (`soil.ts:1338`) called from `agronomy.ts:1525` with `days: 1/4` | Daily rate `min(0.5, 0.02 + OM*0.006)`, clamped 0..1 | source-verified | pass |
| Carryover written back | `agronomy.ts:1607`, `:1871` | Persisted | source-verified | pass |
| Year boundary does not reset | `advancePhase` (`clock.ts:128`) rolls yearIndex only; no weed reset in `tick.ts:83` or `state/invariants.ts` | State survives the year boundary | source-verified | pass |
| Spray resistance carries across years | `fieldMoaResistanceDetail` (`agronomy.ts:645`) loops `priorYearSpraysByMode` (`:567`), resets the streak per year but keeps the resistance map | Second season inherits accumulated resistance | source-verified | pass |
| Mechanical stamp is per-year | `weedResistanceForOrder` (`crop-operations.ts:184-250`): `sameMode` requires `prior.yearIndex === completedClock.yearIndex`, else `accrued = 0` | Mechanical stamp resets at a new crop year (by design); carrier uplift still applies | source-verified | note |
| Second-season consequence: seedbank | `fieldPestQuality` (`agronomy.ts:1085`: `0.2 * seedbank`), `soilMemoryYieldFactor` (`yield.ts:384-390`: `1 - 0.15*seedbank`) | A first-season escape lowers second-season quality/yield | source-verified | pass |
| Second-season consequence: carryover | `crop-completion.ts:857` planting fitness `1 - 0.15*carryover`; `field-work.ts:308` `carryoverPlantBackMet` refusal (`PLANT_BACK_RESIDUE`) | Carryover reduces yield and blocks planting inside the interval | source-verified | pass |
| Second-season consequence: resistance | `fieldMoaResistance` → `fieldPestQuality` post-spray ceiling (`agronomy.ts:1104`) and `sprayThresholdBlock` (`field-work-resistance.ts:253`) | Prior-season sprays reduce control and can refuse a spray in year 2 | source-verified | pass |
| Mechanical resistance stamp persists on field | `FieldState.weedResistance` write at `crop-operations.ts:1760` | Survives ticks/phases; read at `:197` | source-verified | pass |
| Work-order history is retained | no pruning of `state.workOrders` in engine; hub checks only id uniqueness (`invariants.ts:1472`) | Spray history needed for cross-year resistance is present | source-verified | pass |

## End-to-end trace (persistence)

| Link | Exact source | Evidence class |
|---|---|---|
| Public tools | `advance_one_day` / `end_phase` to cross the boundary; `get_field_status`, `scout_field` to observe | source-verified |
| Registration / availability | phase `*` reads; `advance_one_day` in `clock` domain | source-verified |
| Handler | read tools; tick systems do the write | source-verified |
| Engine mutation | `advanceWeedSeedbank` + `decayHerbicideCarryover` each tick; spray completion writes carryover (`crop-operations.ts:1212`) and seedbank; mechanical completion writes `weedResistance` | source-verified |
| Scheduler / Night | agronomy system runs every phase (`tick.ts` CANONICAL_SYSTEM_ORDER `:25-42`) | source-verified |
| Persisted state | `field.weedSeedbank`, `field.herbicideCarryover`, `field.weedResistance`, `state.workOrders` | source-verified |
| Invariants | `assertFieldChemicalState` (`state/invariants.ts:750`) each tick with `validate ?? true` | source-verified |
| Observation / alert | `weed:` alerts, `weed_projection:` forecast, `fieldRisk`, `sprayResistance`, `carryover` band + `daysToSafe` | source-verified |
| Ledger/NAV | none at rollover; costs already posted per order | source-verified |

## Stage verdict

**Pass (source-verified).** Seedbank, herbicide carryover and spray resistance survive tick,
phase and year boundaries, and a second season prices prior choices through the seedbank
penalty, planting fitness/plant-back and the spray-resistance ceil. Caveat: the mechanical
`weedResistance` stamp resets its factor at a crop-year boundary (intentional, but combined
with WR-03 it is the only state an agent cannot read).
