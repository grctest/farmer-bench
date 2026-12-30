# Stage 06 — Planting calendar: right, too early, too late

## Scope checked

Full window Mar 20–Apr 25; optimum Apr 1–15; `PLANTING_SLOPES`; calibrated planting
yield factor; soil-temperature gate; `FINAL_PLANTING_DAYS` day 120 and
`FINAL_PLANTING_VOID_FACTOR`; replant work order; prevented planting day-120 calendar;
bu/ac seed debit on initial plant and replant.

## Evidence matrix

| Gate | Surface | Registration / availability | Handler / mutation | Persisted state | Observation / ledger | Source symbol | Class | Result |
|---|---|---|---|---|---|---|---|---|
| Window and optimum | `get_crop_guide` | read-only | catalog window Mar 20–Apr 25 / Apr 1–15; `PLANTING_SLOPES.oats` optimalDay 100 | — | guide payload | `catalog/data/crops/oats.json`, `timing-curves.ts#PLANTING_SLOPES` | source-verified | Pass |
| Yield penalty | `plant_field` completion | planting phases | `calibratedPlantingYieldFactor` (`spring_grain`), fallback `plantingDateYieldFactor` | `cropStand.plantingFitness` | field status limiters | `timing-curves.ts#plantingDateYieldFactor`, `calibratedPlantingYieldFactor`, `crop-completion.ts:853` | source-verified | Pass |
| Soil-temp gate | `plant_field` | planting phases | `calibratedPlantingSoilTempGate`/`soilTemperatureGate`; `COLD_SEEDBED_ZERO_YIELD` | seed quality | warning/data | `timing-curves.ts#soilTemperatureGate`, `registry-work-order-planting.ts:1502` | source-verified | Pass — early warns; frozen blocks |
| Final planting / insurance | plant completion + insurance | — | `FINAL_PLANTING_DAYS.oats = 120`; `finalPlantingCoverage` → `FINAL_PLANTING_VOID_FACTOR` 0.7 | `finalPlantingCoverage` on order effect | order data | `timing-curves.ts#FINAL_PLANTING_DAYS`, `finalPlantingCoverage`, `crop-completion.ts:863` | source-verified | Pass |
| Replant trigger | `replant_status` / `plant_field` | planting after failed/thin stand | `REPLANT_TRIGGERS.oats` (threshold 1,054,000 / target 1,240,000 / day 130); `applyPlantCompletion` replant branch requires `failed`/`replantRecommended` | new stand | replant advice | `timing-curves.ts#REPLANT_TRIGGERS`, `crop-completion.ts:798` | source-verified | Pass |
| Seed debit | `plant_field` / replant | — | `seedUnits` (whole bu) consumed from seed lot or provisional cost; population factor | inventory seed lot | ledger seed expense | `registry-work-order-planting.ts#resolveSeedInventory`, `postPlantingSeedExpense` | source-verified | Pass (whole-bu rounding on odd acreage) |
| Prevented planting | insurance engine | claim path | day-120 calendar via `FINAL_PLANTING_DAYS` | claim | ledger | `engine/insurance-engine.ts` | source-verified | Pass (calendar shared) |

## End-to-end trace

1. **Exposed** — `plant_field` accepts crop/seed/machine; `get_crop_guide` publishes the
   window and optimal band; `get_planting_status`/observability reads the calendar.
2. **Reachable** — the early-spring window is reachable after the soil warms past the
   4 °C gate; a wet/frozen field is refused with an enabling tool.
3. **Executed** — `plant_field` creates a work order, binds/schedules a planter and
   operator, and consumes seed; replant is a new planting order.
4. **Effective** — planting after the optimum/end loses yield through the calibrated
   tier; after day 120 coverage is voided with 0.7 factor; the seed rate 2.5 bu/ac is
   validated against the population band.
5. **Observable** — cold-seedbed warnings, population warnings, `OUTSIDE_CATALOG_WINDOW`
   (where applicable) and `finalPlantingDay` are published.
6. **Settled/durable** — the stand's planting day/fitness and seed consumption persist.
7. **Repeatable** — the calendar and insurance deadline are catalog constants reused
   every year.

## Assessment

Source-verified pass. Note the 2.5 bu/ac rate means a 35-acre field needs 87.5 bu; the
tool's whole-integer `seedUnits` field forces the agent to round up (88), which is a
minor agent friction but succeeds. No new defect.
