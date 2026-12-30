# Stage 1 — Identity, catalog and acquisition

**Verdict: Partially functional.**

Fixed-seed ruleset/scenario/horizon for any evidence: ruleset `realism_v1`, detail `individual`, opening standard farm, 365-day horizon (year 0). No runtime probe was executed; every row below is `source-verified`.

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| Exposed | Catalog row `bees`: name `Bees`, units `<=30 colonies`, housing `apiary`, feed `sugar-syrup`, cycle `seasonal`, products `honey_extracted` + `pollination`, `purchase_price_cents_per_head` 25000 | `src/farmbench/catalog/data/animals/animals.json` | source-verified |
| Exposed | `parseAnimalCatalog` validates the animal bundle through the shared Ajv schema | `src/farmbench/catalog/animals.ts#parseAnimalCatalog` | source-verified |
| Exposed | `ANIMAL_IDS` includes `bees` | `src/farmbench/catalog/schemas.ts#ANIMAL_IDS` | source-verified |
| Reachable | `manage_bees` is provider-visible (533 provider-visible tools, `domain: apiary`, `phase: M/A/E`, no `prerequisite`, no `available` predicate), so it is callable before any colony exists | `src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries` | source-verified |
| Executed | `manage_bees` is the only registered tool with that name (single registry entry), dispatching to `manageBees` → `manageBeesCore` → establish fall-through | `src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBees` | source-verified |
| Executed | Establish checks `state.apiary.length >= rules.max_colonies` (30), `cashCents < hive_value_cents` (25000), allocates monotonic `B-###`, writes the colony into `state.apiary`, posts debit apiary / credit cash, persists `apiaryColonyHighWater` | `registry-livestock-bees.ts:manageBeesCore` | source-verified |
| Effective | Establish seeds `starting_population` 20000, `starting_health_pct` 80, `starting_mite_level` 0.1, queenright, placement `yard`, `valueCents` = 25000 × 80% = 20000 | `catalog/data/apiary/apiary.json` + `manageBeesCore` | source-verified |
| Rejection | `buyLivestock` returns `USE_APIARY_TOOL` with `enablingTool: 'manage_bees action=establish'` for `speciesId === 'bees'` | `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` | source-verified |
| Rejection (gap) | `buy_livestock` input schema builds `species` from `ANIMAL_IDS.filter(id => id !== 'bees')`, so the dispatcher's schema validation rejects `species: 'bees'` as `VALIDATION_ERROR` before the handler's `USE_APIARY_TOOL` branch is reached | `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` | source-verified |
| Observable | Observation publishes `apiary` projections and `apiaryAlerts`; `get_apiary_quality` publishes per-colony state; `assess_hive_siting` publishes siting | `observe-views.ts#buildObservationTail`, `registry/foundation.ts#apiaryQuality` | source-verified |
| Settled | Establish posts one balanced APIARY/CASH ledger entry; NAV sums `state.apiary[].valueCents` | `engine/scoring.ts` (apiary NAV sum) | source-verified |
| Invariant | Duplicate colony ids rejected by `UNIQUE_ID_COLLECTIONS` ('apiary colony'); high-water must be >= highest live id | `engine/state/invariants.ts#assertStateInvariants` | source-verified |

## Trace

1. `TOOL_REGISTRY` builds from `apiaryToolEntries`; one entry named `manage_bees` (`src/farmbench/tools/livestock/apiary.ts`).
2. Dispatcher resolves `findTool('manage_bees')`, validates args (permissive generated schema with 2005 properties incl. `action`, `colonyId`), then invokes `invokeApiaryTool`.
3. `invokeApiaryTool` forwards non-contract actions to `manageBees` (`registry-livestock-bees.ts`).
4. `manageBeesCore` reads `action = 'establish'` and falls through the action ladder to the acquisition block.
5. Guards: catalog present; `state.apiary.length >= max_colonies` → `CAPACITY_EXCEEDED`; `cashCents < hive_value_cents` → `INSUFFICIENT_FUNDS` with `enablingTool: borrow_operating_line`.
6. Mutation: `allocateColonyId` (monotonic `B-###`), push colony, post ledger (apiary debit / cash credit), update cash, persist `apiaryColonyHighWater`.
7. Store: `state.apiary` is part of `FarmState` snapshots, checked by `assertStateInvariants` (unique ids, non-negative value/population, high-water).

## Findings

- **F-02 (Medium):** the `buy_livestock` `USE_APIARY_TOOL` redirect is unreachable through the validated dispatcher because the `species` enum excludes `bees`. Behaviour is safe (the purchase is still refused) but the refusal is a generic `VALIDATION_ERROR` without the `manage_bees establish` hint required by the prompt.
- **F-06 (Low):** the prompt names `src/farmbench/engine/state/invariants.ts#assertApiaryContracts`; the symbol actually lives in `invariants-livestock.ts` and is wired at `invariants.ts:175`. Documentation-pointer drift only.
- No acquisition bypass exists: `buyLivestock` has a second, handler-level `bees` refusal, so even a validation bypass cannot create a livestock herd of bees.
