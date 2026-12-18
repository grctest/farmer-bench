# Stage 4 — Live settlement path

**Result: fully functional.** Evidence class: **source-verified**.

## Evidence matrix

| Gate | Evidence | Class | Pass |
|---|---|---|---|
| Exposed | `pests.ts#advancePestPressure` (87-116) exported via `public/engine.ts:267` and `public/engine-production.ts:41`; `diseaseInfectionPressure` via `crop-zones.ts#cropWeatherStress`; `sclerotiniaDiseasePressure` via `crop-completion-harvest.ts:328`. | source-verified | yes |
| Reachable | A corn/corn_early stand in a susceptible stage with seeded weather is present in the canonical opening on seed 1; no hidden enabling seam. | source-verified | yes |
| Executed | `advancePestPressure` called at `agronomy.ts:940` inside `pestPressureComponents`; `diseaseInfectionPressure` at `crop-zones.ts:1934`, called each tick from `agronomy.ts:1612`; `sclerotiniaDiseasePressure` at `crop-completion-harvest.ts:328` (dry-bean/sunflower only — **not applicable to corn/GLS**). | source-verified | yes |
| Effective | The tick writes `stand.infectionPressure`/`leafWetnessHours` (`agronomy.ts:2081`) and folds pest quality into `cumulativeQuality`, which harvest reads. | source-verified | yes |
| Observable/recoverable | `get_field_status` exposes both persisted numbers (`observability.ts:685-686`); settlement fault is recorded as `settlementFailedReason` + `CROP_SETTLEMENT_FAILED` notice (`scheduler/index.ts:157-171`). | source-verified | yes |
| Settled/durable | Persisted on `field.cropStand`, validated each tick, consumed at harvest. | source-verified | yes |
| Repeatable/economical | Seeded hash drift (`agronomy.ts:913-918`) plus bounded accrual (`pests.ts:48-83`, cap 10,000 bp, daily cap 2,500 bp). | source-verified | yes |

## Complete trace

- **Public tool / action / schema:** no direct mutation tool advances pressure;
  it is advanced by the agronomy system during `end_phase` → `runTick`
  (`facade.ts#endPhase`, `tick.ts#runTick`). The agent's levers are
  `scout_field`, `spray_field` and `release_beneficials` (covered elsewhere).
- **Registration / availability predicate:** agronomy is a canonical tick
  system in `tick.ts#CANONICAL_SYSTEM_ORDER` (slot index 4);
  `assertSameSystemSet`/`validateSystemOrder` reject missing/extra/out-of-order
  systems (`tick.ts:90-93, 127-162`).
- **Handler / engine mutation:** `advancePestPressure` applies bounded daily
  growth with treatment efficacy; `pestPressureComponents` then filters to the
  selected GLS guild and zeroes it outside `susceptibleStages`
  (`agronomy.ts:971-996`). `cropWeatherStress` computes leaf-wetness infection
  pressure with the GLS profile, canopy susceptibility by stage, inoculum from
  same-crop field history, and a 0.3 multiplier for a recent fungicide
  (`crop-zones.ts:1915-1946`).
- **Scheduler / Night caller:** `agronomy.ts#createAgronomySystem` runs every
  tick; work orders are settled by the scheduler/Night path
  (`finance-night.md#Night and work-order wiring`,
  `scheduler/index.ts#recordCompletedWorkOrder` at :2540).
- **Persisted state / invariants:** `field.cropStand.infectionPressure`,
  `leafWetnessHours`, `cumulativeQuality`; `state/invariants.ts#assertFieldChemicalState`
  (`:701-719`) bounds resistance, `assertSummaryInvariants` runs every tick.
- **Observation / alert:** `pestObservationAlerts` raises a threshold alert
  from persisted scouting history (`pests.ts:735-800`); the field status read
  publishes the persisted pressure.
- **Ledger / NAV settlement:** treatment charge posted by the agronomy charge
  pass (`agronomy.ts:809-839`); loss reaches NAV via lot value at harvest
  (stage 6) and standing-crop value before harvest.
- **Exact source symbols:** `src/farmbench/engine/pests.ts#advancePestPressure`,
  `src/farmbench/engine/crop-zones.ts#cropWeatherStress`,
  `src/farmbench/engine/agronomy.ts#pestPressureComponents`,
  `src/farmbench/engine/tick.ts#runTick`.
- **Evidence class:** source-verified (no runtime probe).

## Scope note

The prompt's `sclerotiniaDiseasePressure → crop-completion-harvest.ts` leg is a
**dry-bean/sunflower** settlement path: `sclerotiniaHarvestSettlement` returns
`diseaseFactor:1, diseasePressure:0` for any other crop
(`crop-completion-harvest.ts:305-312`). For GLS on corn the live disease path is
`cropWeatherStress → diseaseInfectionPressure` plus the corn branch at
`crop-completion-harvest.ts:1189-1213`. Reporting the Sclerotinia leg as the GLS
settlement path would be wrong; it is correctly not applicable.
