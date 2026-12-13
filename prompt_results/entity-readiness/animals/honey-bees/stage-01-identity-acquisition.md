# Stage 1 - Identity, catalog and acquisition

## Verdict

**Fully functional** for identity and acquisition, with one Low observability defect (HB-08). A colony can only be acquired through `manage_bees establish`; the livestock path cannot buy bees.

## Evidence matrix

| Gate | Evidence | Exact symbol | Class |
|---|---|---|---|
| Exposed | `bees` is an animal id; `manage_bees` is one `apiaryToolEntries` entry, order 82, phase `M/A/E`, no placeholder/shadow duplicate | `src/farmbench/catalog/schemas.ts#ANIMAL_IDS`, `src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries` | source-verified |
| Catalog identity | `id: bees`, name `Bees`, `units: <=30 colonies`, `housing: apiary`, `cycle: seasonal`, feed `sugar-syrup`, products `honey_extracted` + `pollination`, purchase price 25,000c | `src/farmbench/catalog/data/animals/animals.json` (bees row), `src/farmbench/catalog/animals.ts#parseAnimalCatalog` | source-verified |
| Colony rules | `max_colonies 30`, `hive_value_cents 25000`, starting population 20,000, health 80, mite 0.1, nectar days 60-240, 0.08 kg/day, 0.001 mite/day, 0.0005 mortality/day, 15 kg winter target | `src/farmbench/catalog/data/apiary/apiary.json`, `src/farmbench/catalog/schemas.ts#ApiaryCatalogSchema` | source-verified |
| Reachable | `manage_bees` has no `available` predicate or prerequisite, so `establish` is reachable with an empty apiary; it needs catalog, cash >= 25,000c and < 30 colonies | `src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBeesCore` | source-verified |
| Executed | `establish` allocates a monotonic `B-nnn` id, writes a colony with 20,000 pop / 80 health / 0.1 mites / queenright / yard placement, debits `apiary` 25,000c and credits `cash`, persists the high-water mark | `src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBeesCore`, `src/farmbench/engine/apiary-gates.ts#allocateColonyId` | source-verified |
| Livestock rejection | `buy_livestock` handler returns `USE_APIARY_TOOL` with `enablingTool: manage_bees action=establish` for `bees` | `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` | source-verified |
| Schema parity | The `buy_livestock` species union filters `bees` out (`ANIMAL_IDS.filter(id => id !== 'bees')`), so the specific redirect is not reachable through the exported schema - the caller gets generic argument validation instead | `src/farmbench/tools/livestock/livestock.ts` (`buy_livestock` `inputSchema`) | source-verified (HB-08) |
| Observable | Successful `establish` returns the new apiary entry; `inspect` returns colony condition plus an observation projection; insufficient cash names `borrow_operating_line`; the 31st colony returns `CAPACITY_EXCEEDED` | `manageBeesCore`, `apiaryObservationProjection` | source-verified |
| Durable | The colony lives in `state.apiary` and is serialized by the persisted JSON state; the id high-water mark is in `extendedSystems.apiaryColonyHighWater` | `src/farmbench/persistence/persisted-json.ts` (`state.apiary`), `src/farmbench/engine/state/invariants-livestock.ts` | source-verified |
| Economic | 25,000c cash out; the recorded colony `valueCents` starts at `25000 * 80/100 = 20,000` and is recomputed every tick from population/health/siting | `src/farmbench/engine/bees.ts#createApiarySystem` | source-verified |

## Trace

`ANIMAL_IDS` is the public anchor and includes `bees`; the apiary catalog is loaded through `ApiaryCatalogSchema`; the tool is registered once in `TOOL_REGISTRY` through `apiaryToolEntries` and dispatched by `invokeApiaryTool` into `manageBees`. `establish` is the last branch of `manageBeesCore`, after the inspection, upkeep and per-action handlers, so no other branch can claim it. `allocateColonyId` reads both live ids and the persisted high-water mark, then the handler writes the new colony and the ledger entry in one state transition.

The livestock buy path cannot create a bee colony: the exported schema excludes `bees` and the handler redirect exists behind it. This is the correct business outcome (no bypass) but a poor rejection surface (HB-08).

## Findings

- **HB-08 (Low)** - the `USE_APIARY_TOOL` redirect is unreachable through the public `buy_livestock` schema.
