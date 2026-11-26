# Stage 1 — Identity, catalog and acquisition

**Stage verdict: Fully functional**, with one High bypass (LH-03) and one Low catalog-text drift (LH-14). Evidence class: `source-verified` throughout; the fixed-seed run is **not re-probed**.

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| `layer` catalog row with `name: Laying hen`, 350¢/head | source-verified | `catalog/data/animals/animals.json:5-21` | pass |
| `parseAnimalCatalog` validates unique IDs and facility refs | source-verified | `catalog/animals.ts:17-45` | pass |
| 1,500-head species cap constant | source-verified | `tools/livestock/registry-livestock-sales.ts:1044-1052` (`layer: 1500`) | pass, but see bypass |
| Housing cap constant exists and has live callers | source-verified | `engine/livestock-constants.ts:7-15`; callers `livestock-tick.ts:747`, `livestock-welfare.ts:93`, `poultry.ts:287` | pass |
| `buy_livestock` registered once, livestock domain, M/A/E | source-verified | `tools/livestock/livestock.ts:23-34`; duplicate guard `tools/registry.ts:432-441` | pass |
| Acquisition debits 350¢/head and posts ledger | source-verified | `registry-livestock-sales.ts:1228-1241, 1245-1253, 1388-1391` | pass |
| Second purchase cannot exceed cap | source-verified | `registry-livestock-sales.ts:1156-1191` | **fail with housing** (LH-03) |
| "60 starter" is an enforced cap | source-verified | `animals.json:7` (`units` string only); `scenario.ts:142-155` | fail as enforcement (LH-14) |
| Provider visibility / schema | source-verified | `tools/registry.ts:520-522, 586-604`; `input-schema-fallbacks.ts:422-496` | pass |

## Public tool / action and exact schema

- `buy_livestock` — domain `livestock`, phase `M/A/E`, no state `available` predicate (always offered). Generated fallback schema admits `species`, `speciesId`, `head`, `headCount`, `housing` (`'confined' | 'range'`), `housingId`, `counterpartyId`, `daysBred` (`tools/livestock/livestock.ts:24-33`, `tools/input-schema-fallbacks.ts:422-496`, `tools/registry.ts:380-428`). Handler: `registry-livestock-sales.ts:1114` `buyLivestock`.
- `manage_livestock action:inspect` — `herdId`; `available: (state) => state.livestock.length > 0` (`tools/livestock/livestock.ts:8-21`).
- `get_herd_guide` — read-only, publishes the housing matrix including `eggPremiumMultiplier` (`tools/registry/housing.ts:111-122, 676-680`).

## Registration / availability predicate

`TOOL_REGISTRY` is built once, sorted by `order`, and rejects duplicate names (`tools/registry.ts:380-441`). `providerVisibleTools()` filters placeholders only (`registry.ts:520-522`); `buy_livestock` is not a placeholder, so it is provider-visible. `availableToolsForState()` applies each tool's `available`/`prerequisite` plus `LIVESTOCK_ONLY_TOOLS` (`registry.ts:485-517`). `buy_livestock` has none of these, so a correct agent can always buy the starter; `manage_livestock` appears once a herd exists.

## Handler

`buyLivestock` resolves the catalog animal (`registry-livestock-sales.ts:1124-1129`), canonicalises aliases (`canonicalSpeciesId`, `:1075-1111`: `layer|layers|hen → layer`, while `chicken → broiler`, so layer is a real distinct choice), validates an integer `head`, resolves `confined|range` housing (`:1140-1155`), checks the cap (`:1156-1191`), derives state-owned age/price (`:1206-1241`), posts the ledger and creates or extends the herd (`:1242-1341`).

## Engine mutation

New herd: `createId('herd', n)` with `head`, `valueCents = costCents`, 3-day starter feed/water reserves from `animal.daily_feed_kg_per_head` and `daily_water_l_per_head`, `healthPct: 100`, `productUnits: 0`, `manureKg: 0`, `housing`, optional `housingId`, `premisesId`, and a `purchase` movement (`registry-livestock-sales.ts:1284-1340`). Repeat purchase adds head and value to the existing herd and appends another purchase movement (`:1257-1282`). No inventory lot is minted for live birds — head count is the live-bird inventory.

## Scheduler / Night caller

None required for acquisition: it is a synchronous tool mutation. The next `runTick` carries the herd through `createLivestockSystem` (`engine/livestock.ts:332-340`, called in canonical order at `engine/tick.ts:26-43, 99-104`).

## Persisted state + invariants

`HerdState` head/value/reserves/movement (`engine/state/herd-state.ts`), genetics rows per purchased head (`registry-livestock-sales.ts:1342-1357`). `assertStateInvariants` runs every tick (`tick.ts:102-104`), delegates to `assertLivestock`/`assertPoultryState`/`assertPredationState` (`engine/state/invariants.ts:73-75, 116-118`) and checks non-negative reserves, health bounds and housing occupancy (`invariants-livestock.ts:262-279`, `engine/housing.ts:558-611`). There is **no** invariant tying `head` to `HERD_CAPACITY_CAPS`.

## Observation / alert

`projectHerdBlocks` publishes head, reserves, health, product units and housing headroom (`engine/observe-views.ts:1564-1733, 1950-1981`); `get_herd_status` is provider-visible (`tools/registry/foundation.ts:100`). `buildObservation` is the reporting pass in `runTick` (`tick.ts:42`).

## Ledger / NAV settlement

Debit `livestock` / credit `cash` for `costCents = 350 × head` (`registry-livestock-sales.ts:1245-1253`); `finance.cashCents` is rebuilt from the ledger (`:1388-1391`). NAV counts `herd.valueCents` and feed-reserve value (`engine/scoring.ts:452-473`, `scoreFarmRun` at `:813`).

## Exact source symbols

`catalog/animals.ts#parseAnimalCatalog:17`; `catalog/data/animals/animals.json:5-21`; `engine/livestock.ts#createLivestockSystem:332`; `engine/livestock-constants.ts#HERD_HOUSING_CAPS:7`; `tools/livestock/registry-livestock-sales.ts#HERD_CAPACITY_CAPS:1044`, `#buyLivestock:1114`, `#canonicalSpeciesId:1075`; `tools/livestock/livestock.ts#livestockToolEntries:8`; `tools/registry.ts#TOOL_REGISTRY:380`, `#availableToolsForState:498`, `#providerVisibleTools:520`; `runner/dispatcher.ts#invokeTool:798`, `#validateToolArgs:1169`, `normalizeToolArgKeys:1387`.

## Gaps

- **LH-03 (High)**: at `registry-livestock-sales.ts:1167-1191`, `if (housingStruct !== undefined) { checkHousingCapacity(...) } else if (currentHead + head > cap) {...}`. A named coop with a large `capacityHead` (accepted unboundedly by `tools/registry/housing.ts:152-201`) skips the species cap entirely. Density pressure in the tick uses `HERD_HOUSING_CAPS` (`livestock-tick.ts:747-750`) only as a penalty, not a blocker.
- **LH-14 (Low)**: "60 starter" exists only in the catalog `units` string (`animals.json:7`) and the opening scenario (`scenario.ts:146`); no constant or gate enforces 60.
