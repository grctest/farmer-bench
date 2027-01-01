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

## Post-fix verification (2026-12-30)

All verification below was run against the current working tree after the
implementation changes. Only targeted test files, the touched-file lint check,
and a single-seed probe were run; no full-repo suite, type check, build or
golden regeneration was run (per the limited-compute rule).

### Commands and results

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/animals-guardian-dog.test.ts` | **28 pass, 0 fail** (81 assertions) — includes new GD-04, GD-05, GD-06, GD-07, GD-10 and GD-08/GD-11 regressions |
| `bun test tests/care-welfare-evidence.test.ts` | **11 pass, 0 fail** |
| `bun test tests/unit/engine/predation.test.ts` | **11 pass, 0 fail** |
| `bun test tests/unit/w2-sale-gates.test.ts` | **8 pass, 0 fail** |
| `bun test tests/unit/engine/species-husbandry.test.ts` | **7 pass, 0 fail** |
| `bun test tests/unit/engine/seasonal-predation-readiness.test.ts` | **13 pass, 0 fail** |
| `bun test tests/unit/engine/invariants-wave10-livestock.test.ts` | **8 pass, 0 fail** |
| `bun test tests/unit/engine/thermal-early-warning-delivery.test.ts` | **5 pass, 0 fail** |
| `bun test tests/unit/v6-domain-night.test.ts` | 14 pass, **2 fail** — unrelated pre-existing (`disposal records a care task…`, `a one-year-bearing profile…`) |
| `bun test tests/unit/engine/livestock-husbandry-rewards.test.ts` | 15 pass, **2 fail** — unrelated pre-existing (copper toxicity, broiler brooder) |
| `bunx biome check <11 touched files>` | 0 errors from these edits; 4 pre-existing warnings in `livestock-tick.ts` / `registry-livestock-sales.ts` (unrelated lines) |
| `lat check md` | 28 repo-wide pre-existing broken links (e.g. `weather.md`, `tool-plumbing.md`); none from this change |
| `bun prompt_results/entity-readiness/animals/guardian-dog/probes/guardian-dog-seam-probe.ts` | runtime probe output below |

### Probe output (`probes/guardian-dog-seam-probe.ts`)

Seed `animals-guardian-dog`, opening state (day 1), 8-head protected sheep herd
registered for predation; guardian dog herd bought confined, walked, then
assigned via `assignGuardian`:

| Dog head | Predation risk before | Predation risk after | `assignedGuardianReduction` |
|---|---|---|---|
| 0 | 0.0004017674 | 0.0004017674 | 0 |
| 1 | 0.0004017674 | 0.0001807953 | 0.55 |
| 4 | 0.0004017674 | 0.0000164725 | 0.959 |

The probe confirms the GD-06 fix (four dogs now deter more than one) and the
seam purchase→walk→assign path with a protected-herd-only predation
registration (GD-04).

### Notes on changes needed to run the tests

- `src/farmbench/engine/livestock-processing.ts` previously imported
  `WELFARE_MINIMUM_STANDARD` through `livestock-welfare.ts`, creating an
  import-cycle TDZ that crashed the guardian test module at load. It now imports
  the constant directly from the dependency-free `livestock-constants.ts`.
- No golden/reference artifacts were regenerated. Any schema/reference snapshots
  affected by tool-description strings changed in this fix are intentionally
  left for the repo's own regeneration step (`bun run api:manifest`), which was
  out of scope for this narrow fix.

### Additional import-cycle fix required for verification

- `src/farmbench/engine/livestock-ration.ts` exposed `HEAT_BANDS` /
  `HEAT_REFERENCE_HUMIDITY_PCT` that `livestock-depth.ts` read at module init,
  while `livestock-ration.ts` transitively re-imported `livestock-depth.ts`. That
  cycle threw `ReferenceError: Cannot access 'HEAT_BANDS' before initialization`
  when the guardian test loaded its import graph. Both constants now live in the
  dependency-free `src/farmbench/engine/livestock-constants.ts`, are re-exported
  from `livestock-ration.ts` for API compatibility, and `livestock-depth.ts`
  imports them from the constants module. `livestock-depth.ts` still has one
  pre-existing `noShadow` lint warning on an untouched line.
