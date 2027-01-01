# 02 — Populations

Stage goal: read the population guide, set seed populations per crop/field, verify catalog
seed-rate units, population-factor capping, out-of-band warnings, seed availability and
seed-cost math.

## Stage verdict

**Partially functional** (source-verified). Seed-rate conversion, the 20 % population floor,
population-factor capping, seed inventory gating and seed charge are live. On the default
zoned ticket the population target/`targetPopulationPerAcre` argument is dropped, the
out-of-band population warning is not raised, and the returned `seedCostCents` is a
provisional estimate rather than the value the ledger debits.

## Evidence matrix

| Gate | Public surface (schema) | Registration / availability | Handler | Engine mutation | Scheduler/Night | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Population guide | `get_seed_population_guide` (`cropId`/`crop_id`) | `w3-read-tools.ts:352`, order 1.99, phase `*`, read-only | invoke | reads `seedPopulationForCrop` / `seedPopulationBandFor` | none | none | returns `band`, `plantedSeedsPerAcre`, `finalStandSeedsPerAcre`, `accepted`, `unresolved`, `enablingTool: plant_field` | none | `src/farmbench/catalog/seed-populations.ts:203`, `:229`; `w3-read-tools.ts:352` | source-verified |
| Seed-rate units | `plant_field` (`seedUnits`/`seed_units`) | `field-work.ts:255`, phase `*`, domain `field_work`; Night blocks at dispatcher (`PHASE_NOT_ALLOWED`) | `createPlantingWorkOrder` | `seedRateSeedsPerAcre` converts `seeds/ac` / `lb/ac` / `bu/ac` | — | seedUnits must be a whole safe integer > 0 | `seedUnit` echoed | ticket only | `seed-populations.ts:203`; `registry-work-order-planting.ts:668` | source-verified |
| Population factor & capping | `plant_field` (`populationFactor` ignored unless supplied; `seedUnits`) | same | `seedPopulationOutcome` | `popFactor = min(1, seedUnits / targetUnits)`; floor 0.2 refused below (whole-field and zoned) | — | `effectData.populationFactor` | echoed | — | `registry-work-order-planting.ts:120-164` (`seedPopulationOutcome`) | source-verified |
| Target population | `plant_field` (`targetPopulationPerAcre` / `targetPopulation` / `target_population`) | same; declared in closed schema | whole-field: validated, written into `effectData`; **zoned: not read** | whole-field only | — | whole-field `effectData.targetPopulationPerAcre`; zoned drop | — | — | `registry-work-order-planting.ts:1100-1180` vs `:2170-2220` | source-verified |
| Out-of-band warning | `plant_field` | same | whole-field `warnings` push when effective seeds/ac outside band; **zoned path never computes/returns one** | — | — | — | — | — | `registry-work-order-planting.ts:1100-1135` (whole) vs `:2140-2240` (zoned) | source-verified |
| Seed inventory availability | `plant_field` | same | `requireSeedInventoryForPlantOrder` | checks seed product lot quantity ≥ seedUnits | before binding; on shortage order queued with `order_input` | `seedInventoryRequired` on effectData | `INSUFFICIENT_INVENTORY` with `enablingTool: order_input` | none | `input-market.ts:1420`; `registry-work-order-planting.ts:2240` | source-verified |
| Seed charge | `plant_field` on bind | same | `consumeSeedInventoryForPlantOrder`, `applyEffects` | posts `seed` debit / `inventory` (or `cash`) credit once, when bound | on activation | `inputMarketSeedConsumption.workOrderIds` idempotency; `seedSettled` flag | — | one ledger entry per bound ticket | `input-market.ts:1490`; `registry-work-order-planting.ts:2255-2290` | source-verified |
| Seed-cost math (reported) | `plant_field` response | same | zoned returns provisional `seedCostCents`; whole-field returns actual inventory value | — | — | — | response `seedCostCents` | ledger uses `expenseCents` (actual value) | `registry-work-order-planting.ts:2263, 2314` | source-verified |

## Population-factor and unit arithmetic (source-verified)

- `seedRateSeedsPerAcre(cropId, rate)` returns `quantity` for `seeds/ac`, `quantity ×
  seedsPerPound` for `lb/ac` (provisional seed-count table), `quantity × lb/bu ×
  seedsPerPound` for `bu/ac`; returns `null` when metadata is missing.
- `seedPopulationOutcome` caps `popFactor` at 1 (over-seeding has no extra effect) and
  refuses below 0.2 with `VALIDATION_ERROR` listing `minimumSeedUnits`.
- `seedUnits` is a total over `bookedAcres`; `targetUnits = catalogRate × bookedAcres`.
- On the zoned path `bookedAcres` is the sum of the booked zone acres, not the field acres —
  an agent passing field-total `seedUnits` for a one-zone booking is under-seeding relative
  to its intent without a warning (no out-of-band check on this path). See F-SP-04/F-SP-12.

## Gate summary

| Gate | Result |
|---|---|
| Exposed | yes (`seedUnits`/`seed_units`, `targetPopulationPerAcre`, `populationFactor` declared) |
| Reachable | yes (crop must be planted, seed in inventory, ticket may queue) |
| Executed | yes (ticket creation, binding, consumption, ledger post) |
| Effective | partial — population factor is applied at stand creation; target/cap math only on whole-field |
| Observable & recoverable | partial — out-of-band warning and target echo absent on zoned path; `seedCostCents` misreported |
| Settled & durable | yes for inventory/cash; idempotent consumption keyed by work-order id |
| Repeatable & economical | partial — seed is charged for planted orders; a seed-unit total is per booked zone acres |

## Findings touched

- F-SP-04 (zoned plant drops establishment args)
- F-SP-09 (zoned `seedCostCents` reported provisional vs ledger actual)
- F-SP-12 (zoned path skips out-of-band warning and legacy cash check)

## Post-remediation status (2026-12-31)

**Functional.** F-SP-12: the zoned path now computes and returns the same
`population_out_of_band` warning as the whole-field path (measured over booked zone
acres) and refuses `INSUFFICIENT_FUNDS` before a no-inventory cash ledger post. F-SP-09:
the zoned response reports the posted `seedCostCents`. F-SP-04: `targetPopulationPerAcre`
is persisted and applied to the zoned stand. Verified in
`tests/unit/agent-readiness-v6-seedbed-plant-population-farmer.test.ts`.
