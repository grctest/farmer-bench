# Stage 1 - Identity, catalog and acquisition

**Verdict: pass (technical).** The `bees` entity exists in the closed animal ID set with a 25,000¢ hive value and a 30-colony ceiling, `buy_livestock` refuses it with a specific redirect, and `manage_bees establish` is a real, reachable, catalog-gated acquisition path that writes a persisted colony record.

## Evidence matrix

| Seam | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Animal ID set | `src/farmbench/catalog/schemas.ts#ANIMAL_IDS` (includes `'bees'`) | source-verified | present |
| Catalog row | `src/farmbench/catalog/data/animals/animals.json` `"id":"bees"` (name `Bees`, `units:"<=30 colonies"`, `products:["honey_extracted","pollination"]`, `purchase_price_cents_per_head:25000`) | committed-artifact | present |
| Catalog parser | `src/farmbench/catalog/animals.ts#parseAnimalCatalog` | source-verified | validates the row; no bees special case needed |
| Apiary rules | `src/farmbench/catalog/data/apiary/apiary.json` (`max_colonies:30`, `hive_value_cents:25000`, `starting_population:20000`, `starting_health_pct:80`, `starting_mite_level:0.1`) | committed-artifact | present |
| Livestock purchase schema | `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` (`buy_livestock`, species union `ANIMAL_IDS.filter(id => id !== 'bees')`) | source-verified | bees not advertised |
| Livestock purchase handler | `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` | source-verified | returns `USE_APIARY_TOOL` with `reason:'use manage_bees establish for colonies'`, `enablingTool:'manage_bees action=establish'`, state unchanged |
| Apiary acquisition tool | `src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries` (`manage_bees`, order 82) | source-verified | registered |
| Establishment handler | `src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBees` → `manageBeesCore` establish branch | source-verified | cap, cash, ledger, high-water, colony record |

## Complete trace

- **Tool/schema.** `manage_bees` is registered once by `apiaryToolEntries` (`src/farmbench/tools/livestock/apiary.ts:42-54`): domain `apiary`, phase `M/A/E`, no `available` predicate (callable on a farm with no apiary), action `manage`. There is no hand-written `inputSchema`, so the provider surface is the generated fallback (`src/farmbench/tools/registry.ts#fallbackInputSchema`) over `COMMON_TOOL_ARG_KEYS`, which includes `colony_id`/`colonyId`, `site`, `quantityKg`, `quantityL`, `inventoryLotId`, `standPlanId`, `waterCheckPassed`, `distanceKm`, `nightMove`, `hiveCount`, `contractId`, `offerId` and `action` (`src/farmbench/tools/input-schema-fallbacks.ts:1199-1279`). Dispatch validation is the broader domain migration schema (`validateToolArgs`), so a legacy spelling still reaches the handler.
- **Registration/availability predicate.** No predicate; the tool exists in every opening state. Colony mutations are then gated inside the handler (cap/cash/inventory/worker), not by tool availability.
- **Handler.** `manageBeesCore` establish branch (`registry-livestock-bees.ts:273-354`): apiary catalog must be loaded; `state.apiary.length >= rules.max_colonies` → `CAPACITY_EXCEEDED`; cash below `hive_value_cents` → `INSUFFICIENT_FUNDS` with `enablingTool:'borrow_operating_line'`; otherwise `allocateColonyId` (`src/farmbench/engine/apiary-gates.ts:55-66`) picks the next monotonic `B-nnn` from live ids and the persisted `extendedSystems.apiaryColonyHighWater`.
- **Engine mutation.** Appends `{colony:{id,healthPct:80,population:20000,honeyKg:0,miteLevel:0.1}, queenStatus:'queenright', placement:'yard', placementFactor:1, placementConfigured:false, valueCents:20000}` and writes `apiaryColonyHighWater`.
- **Scheduler/Night caller.** None needed; synchronous purchase.
- **Persisted state/invariants.** `FarmState.apiary` is part of the snapshot (`src/farmbench/persistence/persisted-json.ts:123`), colony ids are unique (`src/farmbench/engine/state/invariants.ts:1383`), the high-water mark must be ≥ every live id (`src/farmbench/engine/state/invariants-livestock.ts:626-638`), and apiary value/population are in the non-negative sweep (`invariants.ts:1590-1597`). Contracts require live colonies (`invariants-livestock.ts#assertApiaryContracts`, invoked at `invariants.ts:165`).
- **Observation.** `get_apiary_quality` (`src/farmbench/tools/registry/foundation.ts:189-194`, handler `apiaryQuality`) and the apiary block in `get_observation` (`src/farmbench/engine/observe.ts:1661-1728`, built by `observe-views.ts:4356-4480`) publish colony condition.
- **Ledger/NAV settlement.** `postLedgerEntry` debits `apiary` and credits `cash` by 25,000¢; NAV values `state.apiary[].valueCents` as its own bucket with a 0.85 forced-liquidation haircut (`src/farmbench/engine/scoring.ts:805-808`, `:1050-1092`). The persisted `valueCents` is health/population-discounted, so establishing at 80% health books a 20,000¢ asset against a 25,000¢ cash outlay (5,000¢ immediate NAV loss) - documented as the full-condition basis in `src/farmbench/catalog/data/apiary/README.md`.

## Notes

- The prompt's "writes a colony record into `apiary.json`" is doc-level shorthand: `src/farmbench/catalog/data/apiary/apiary.json` is the rules catalog, while colony records persist in `FarmState.apiary` inside the hashed run snapshot. This is terminology, not a defect.
- The 30-colony ceiling is enforced on both writers (`establish` here, `manageBeesSplit` at `registry-livestock-bees-actions.ts:1048-1054`), so a 31st colony is refused on every path.
- No caller can buy bees through `buy_livestock`: the species union hides it and the handler returns the redirect before any cash or herd mutation.
