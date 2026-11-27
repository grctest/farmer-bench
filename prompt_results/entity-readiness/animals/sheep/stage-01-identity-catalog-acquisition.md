# Stage 1 — Identity, catalog and acquisition

**Verdict:** Mostly functional (Exposed, Reachable, Executed, Effective, Observable, Settled pass; one min-flock drift and one cap-bypass defect). Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `sheep`/`Sheep` catalog row, 2 kg feed, 5 L water, 1 kg manure, 25000¢/head, feed list incl. `sheep-mineral` | `src/farmbench/catalog/data/animals/animals.json:77-92` | source-verified |
| Catalog parse + duplicate-ID rejection loads sheep | `src/farmbench/catalog/animals.ts:17` (`parseAnimalCatalog`), `:9` (`loadAnimalCatalog`) | source-verified |
| Buy cap 80 head; distinct species; aliases ewe/lamb→sheep | `src/farmbench/tools/livestock/registry-livestock-sales.ts:1044` (`HERD_CAPACITY_CAPS`), `:1075` (`canonicalSpeciesId`) | source-verified |
| `buy_livestock` tool exposed in `livestock` domain, M/A/E, no availability predicate | `src/farmbench/tools/livestock/livestock.ts:23-34` | source-verified |
| Registry uniqueness, provider visibility, schema export | `src/farmbench/tools/registry.ts:380` (`TOOL_REGISTRY`), `:432` (`TOOL_BY_NAME`), `:520` (`providerVisibleTools`), `:586` (`exportToolSchemas`) | source-verified |
| No hand-written schema; generated closed fallback admits `species`/`speciesId`/`head`/`headCount`/`housing` | `src/farmbench/tools/registry.ts:243-256`; `src/farmbench/tools/input-schema-fallbacks.ts:422-496`, `:574` | source-verified |
| Dispatcher: phase gate, availability, schema validation, alias normalization, idempotency | `src/farmbench/runner/dispatcher.ts:881` (`invokeToolCore`), `:1106`, `:1169`, `:1385`; `src/farmbench/tools/registry-types.ts:276` (`normalizeToolArgKeys`) | source-verified |
| Handler debits cash, creates stable herd id, 3-day starter feed/water, genetics rows, purchase movement | `src/farmbench/tools/livestock/registry-livestock-sales.ts:1114-1416` | source-verified |
| Invalid head/unfunded/out-of-range rejected without minting | `src/farmbench/tools/livestock/registry-livestock-sales.ts:1137`, `:1185`, `:1235` | source-verified |
| Invariants check unique herd ids and non-negative reserves | `src/farmbench/engine/state/invariants.ts:811`, `:910`; `src/farmbench/engine/state/invariants-livestock.ts:262` | source-verified |

## Full trace

- **Public tool / exact schema.** `buy_livestock` (domain `livestock`, action `buy`, phase `M/A/E`) — `src/farmbench/tools/livestock/livestock.ts:26-32`. Generated closed input schema from `fallbackInputSchema()`/`withRequiredArgs()` at `src/farmbench/tools/registry.ts:243-256`, `:392-427`; keys via `COMMON_TOOL_ARG_KEYS` at `src/farmbench/tools/input-schema-fallbacks.ts:482-496` (`species`, `speciesId`, `head`, `headCount`, `housing`). There is **no** required-argument alternative for this tool (`REQUIRED_TOOL_ARGS`, `registry.ts:258-313`), so a missing `species`/`head` reaches the handler and returns `UNKNOWN_SPECIES`/`VALIDATION_ERROR` rather than a dispatch-time error.
- **Registration / availability predicate.** One registration at order 81.1, spread once into `TOOL_REGISTRY` via `livestockToolEntries` (`registry.ts:179`); uniqueness asserted at `registry.ts:432-441`. No `available`/`prerequisite` field: buy is callable from an empty farm, which is required to start the flock. `providerVisibleTools()` includes it (no `placeholder`).
- **Handler.** `buyLivestock()` at `registry-livestock-sales.ts:1114`. Reads `speciesId`/`species`, `head`/`headCount`, `housing`, `housingId`; canonicalizes species (`:1075`); resolves price from catalog (`:1228-1231`); checks integer head >0 (`:1137`), cap (`:1156-1191`), cash (`:1235`); posts balanced ledger `livestock`/`cash` (`:1245-1253`); creates herd with `createId('herd', …)` (`:1284`) and stable `PREM-` id (`:1327`); appends purchase movement; appends one genetics record per head (`:1347-1357`); recomputes `finance.cashCents` from ledger (`:1390`).
- **Engine mutation.** `createLivestockSystem` / `updateLivestock` (`src/farmbench/engine/livestock.ts:332`, `:175`) consume the new herd on subsequent ticks; `advanceHerdForTick` (`src/farmbench/engine/livestock-tick.ts:536`) is the tick owner.
- **Scheduler/Night caller.** Acquisition is a synchronous dispatcher action; no work order. There is no Night caller required for the purchase itself. Tick systems run via `runTick` (`src/farmbench/engine/tick.ts:80`) in `CANONICAL_SYSTEM_ORDER`.
- **Persisted state + invariants.** Herd row has `id`, `speciesId`, `head`, `valueCents`, `feedReserveKg`, `waterReserveL`, `healthPct`, `manureKg`, `housing`, `premisesId` (`:1299-1328`). Invariant hub asserts unique herd ids (`invariants.ts:811`) and non-negative safe-integer sweeps including head/value/reserves (`invariants.ts:910-915`); `assertLivestock` bounds health and reserves (`invariants-livestock.ts:262-279`).
- **Observation / alert.** `get_herd_status` (`src/farmbench/tools/registry/foundation.ts:100`) and `buildObservation` (`src/farmbench/engine/observe.ts:1669`) expose herds; `get_observation` (`src/farmbench/tools/registry/observe.ts:263`). No explicit pre-purchase siting brief targeted at the sheep choice.
- **Ledger / NAV settlement.** Debit `livestock`, credit `cash` (`registry-livestock-sales.ts:1250-1251`); cash reset from ledger (`:1390`). NAV includes `herd.valueCents` and inventory (`src/farmbench/engine/scoring.ts:452-477`).
- **Exact source symbols.** `parseAnimalCatalog` `catalog/animals.ts:17`; `HERD_CAPACITY_CAPS` `registry-livestock-sales.ts:1044`; `canonicalSpeciesId` `:1075`; `buyLivestock` `:1114`; `TOOL_REGISTRY` `tools/registry.ts:380`; `availableToolsForState` `:498`; `invokeToolCore` `runner/dispatcher.ts:881`.
- **Evidence class.** source-verified throughout; no runtime probe.

## §3 specific checks

- **8–80 range:** catalog advertises `units: "8-80"` (`animals.json:79`) but the live handler only rejects `head <= 0` (`registry-livestock-sales.ts:1137`) and enforces the upper cap 80 (`:1156`). A 1-head purchase succeeds in source. → **SH-02 (Medium)**.
- **Distinct choice:** `sheep` is a separate catalog row; `canonicalSpeciesId` maps `ewe`, `lamb`, `sheep` to it, not to a generic alias shared with cattle. Pass.
- **Housing cap enforcement:** `HERD_HOUSING_CAPS.sheep = 80` (`livestock-constants.ts:7`) is used by tick/welfare; buy-side uses the duplicated `HERD_CAPACITY_CAPS`. **Cap is bypassed when `housingId` resolves to a structure** (`registry-livestock-sales.ts:1167-1191` takes the `if` branch and never runs `currentHead + head > cap`). → **SH-03 (High)**.
- **Overgrazing → condition:** `advanceHerdForTick` computes `grazingDensity`, `overstockingConditionPenalty` and mortality uplift at `livestock-tick.ts:822-830`; disclosed via observation heat/stocking views. Pass (stage 2 detail).
- **Out-of-range / unfunded rejection:** source-verified at `:1137`, `:1185`, `:1235`; return codes `VALIDATION_ERROR`, `HOUSING_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS` are known tool codes and do not mutate state. Pass.
