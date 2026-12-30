# Verification

Static re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree.
No runtime probe, dispatcher call or `bun test` run was performed (no operator
authorization); runtime behavior is recorded as **not re-probed**.

## Evidence classes

| Class | Used for |
|---|---|
| `source-verified` | Current `src/` reads and `lat.md/` reads in every stage. |
| `committed-artifact` | `tests/unit/entity-readiness/animals-guardian-dog.test.ts` and `tests/unit/w2-sale-gates.test.ts` (read, not executed). |
| `runtime-probed` | None. |
| `historical` | The prompt's "(post-remediation)" notes (GD-01/GD-02 open; GD-03 refuted). |

Probe setup if later authorized: seed `animals-guardian-dog`, ruleset default,
opening scenario `buildStartingState(catalog)`, horizon 365 days, zero-dog vs
one-to-four-dog protected flock, compared on `predationRisk` and realized losses.

## Source symbol anchors

`present` = symbol found in the cited file; `exported` = exported from that file;
`src files` = number of `src/` files containing the identifier.

| Anchor | Present | Exported | src files |
|---|---|---|---|
| `catalog/animals.ts#parseAnimalCatalog` | yes | yes | 3 |
| `catalog/schemas.ts#ANIMAL_IDS` | yes | yes | 2 |
| `engine/livestock.ts#createLivestockSystem` | yes | yes | 2 |
| `engine/livestock-constants.ts#HERD_HOUSING_CAPS` | yes | yes | 10 |
| `engine/livestock-constants.ts#WORKING_DOG_CAP` | yes | yes | 4 |
| `tools/livestock/registry-livestock-sales.ts#HERD_CAPACITY_CAPS` | yes | yes | 3 |
| `engine/livestock-ration.ts#SPECIES_RATIONS` | yes | yes | 6 |
| `engine/livestock-growth.ts#SPECIES_GROWTH_CURVES` | yes | yes | 10 |
| `engine/livestock-breeding.ts#BREEDING_WINDOWS` | yes | yes | 8 |
| `engine/care.ts#CARE_TASK_SPECS` | yes | yes | 4 |
| `engine/predation.ts#predationRisk` | yes | yes | 1 |
| `engine/predation.ts#installPredatorControl` | yes | yes | 2 |
| `engine/predation.ts#assignGuardian` | yes | yes | 2 |
| `engine/predation.ts#assignedGuardianReduction` | yes | yes | 1 |
| `engine/species-husbandry.ts#guardianWalkReduction` | yes | yes | 2 |
| `engine/species-husbandry.ts#withoutGuardianWalkStamp` | yes | yes | 3 |
| `engine/species-husbandry.ts#SPECIES_CHORES` | yes | yes | 2 |
| `engine/species-husbandry.ts#performSpeciesChore` | yes | yes | 2 |
| `engine/livestock-sale-gate.ts#livestockSaleGate` | yes | yes | 6 |
| `engine/livestock-sale-gate.ts#workingAnimalNotSaleable` | yes | yes | 1 |
| `engine/livestock-sale-gate.ts#procedureAdjustedSaleCents` | yes | yes | 2 |
| `engine/livestock-processing.ts#processorDeliveryAcceptance` | yes | yes | 3 |
| `engine/livestock-welfare.ts#transportWelfare` | yes | yes | 5 |
| `engine/livestock-welfare.ts#herdWelfare` | yes | yes | 11 |
| `engine/livestock-health.ts#recordTreatment` | yes | yes | 9 |
| `engine/livestock-disease.ts#advanceHerdDisease` | yes | yes | 2 |
| `engine/observe.ts#buildObservation` | yes | yes | 10 |
| `engine/tick.ts#runTick` | yes | yes | 7 |
| `engine/ledger.ts#postLedgerEntry` | yes | yes | 80+ |
| `engine/scoring.ts#scoreFarmRun` | yes | yes | 12 |
| `engine/state/invariants.ts#assertStateInvariants` | yes | yes | 14 |
| `engine/calibrated-livestock.ts#normalizeCalibratedSpeciesId` | yes | yes | 1 (called in-file) |
| `engine/livestock-constants.ts#WELFARE_MINIMUM_STANDARD` | yes | yes | 6 |

## Source files read

`catalog/animals.ts`, `catalog/schemas.ts`, `catalog/data/animals/animals.json`,
`engine/calibrated-livestock.ts`, `engine/care.ts`, `engine/labor-system.ts`,
`engine/ledger.ts`, `engine/livestock-breeding.ts`, `engine/livestock-constants.ts`,
`engine/livestock-disease.ts`, `engine/livestock-growth.ts`,
`engine/livestock-health.ts`, `engine/livestock-processing.ts`,
`engine/livestock-ration.ts`, `engine/livestock-sale-gate.ts`,
`engine/livestock-tick.ts`, `engine/livestock-value.ts`, `engine/livestock-welfare.ts`,
`engine/livestock.ts`, `engine/manure-storage.ts`, `engine/observe.ts`,
`engine/observe-alerts.ts`, `engine/observe-views.ts`, `engine/predation.ts`,
`engine/scoring.ts`, `engine/species-husbandry.ts`, `engine/state/herd-state.ts`,
`engine/state/invariants.ts`, `engine/state/invariants-livestock.ts`,
`engine/tick.ts`, `engine/water-operations.ts`, `engine/wellbeing-system.ts`,
`engine/zone-observability.ts`, `tools/livestock/livestock.ts`,
`tools/livestock/registry-livestock.ts`,
`tools/livestock/registry-livestock-husbandry.ts`,
`tools/livestock/registry-livestock-sales.ts`, `tools/registry.ts`,
`tools/registry/foundation.ts`, `tools/registry/predation.ts`,
`tools/registry/species-husbandry.ts`, `tools/input-schema-fallbacks.ts`.

## lat.md references

Resolved: `lat.md/livestock.md`, `lat.md/livestock-systems.md`,
`lat.md/environmental-systems.md`, `lat.md/spatial-realism.md`,
`lat.md/state-seams.md`, `lat.md/invariants.md`, `lat.md/weather.md`,
`lat.md/scheduler.md`, `lat.md/machinery-labor.md`,
`lat.md/marketing-channels.md`, `lat.md/finance.md`, `lat.md/catalog.md`,
`lat.md/catalog-domains.md`, `lat.md/catalog-loaders.md`, `lat.md/tool-catalog.md`,
`lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`,
`lat.md/enterprise-economics.md`, `lat.md/scoring.md`, `lat.md/tools.md`.

## Summary

- Anchors checked: 33; missing: 0; unexported: 0; zero-caller anchors: 0
  (`normalizeCalibratedSpeciesId` is called in-file by `resolveLivestockRoleBaseline`
  and `livestockRoleForHerd`).
- No files in `src/`, `tests/`, `lat.md/`, catalogs or configuration were modified.
- `prior/` and `probes/` (if later present) were not touched.
