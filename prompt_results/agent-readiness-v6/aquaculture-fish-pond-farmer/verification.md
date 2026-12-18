# Verification

**Run identity:** seed `1` · realism_v1 · standard opening · 365 days · source-only.

This audit was source-first. No test suite, check chain, fixed-seed dispatcher probe or live model provider was run, and no file under `src/`, `tests/`, `lat.md/`, a catalog or configuration was modified. One read-only registry evaluation (`bun -e` importing `TOOL_REGISTRY` and printing the fish tool input schemas) confirmed the hand-derived schema keys; no session was created and no tool was dispatched. No behavioural claim rests on it alone.

## Method

1. Read the design-doc set: root `README.md` and `CHANGELOG.md`, and the non-test Markdown directly under `lat.md/`. A whole-tree search for `fish|aquaculture|pond` over `lat.md/` (55 matches) was reviewed so no fish statement was missed; the focus docs named in the prompt (`livestock-systems`, `land-water`, `enterprise-economics`, `catalog`, `catalog-domains`, `finance`, `finance-night`, `scoring`, `marketing-channels`, `events-markets`, `state-model`, `state-seams`, `invariants`, `scheduler`, `tool-catalog`, `tool-plumbing`, `lat`, `provenance-integrity`) were read in full or in their fish-relevant entirety.
2. Formed current findings from source before consulting prior reports. Then read `prompt_results/consequences/animals/10-fish-pond/` and `prompt_results/entity-readiness/animals/fish-pond/` as **historical** leads and re-derived each one.
3. Read the owners of every named symbol in section 4 of the prompt and grepped for their callers: registry entries, availability, handlers, engine mutations, Night callers, invariants, observation and scoring.
4. Derived arithmetic from published constants (pond capital per acre, fingerling/feed cost, yield, price, grade multipliers, survival floor, care costs, wear and repair).
5. Read committed artifacts (`docs/reference/scripted-year-baseline.json`, `docs/reference/tools/livestock-9.json`, `docs/reference/tools/markets-18.json`) and labelled them `committed-artifact`, never as proof of current runtime behaviour.

## Named-symbol check (prompt section 4)

| Symbol | Found | Live caller / status |
|---|---|---|
| `tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` | yes | registers all 8 fish entries at orders 149-152.7 |
| `tools/registry.ts#TOOL_REGISTRY` | yes | built once; duplicate names throw at construction |
| `tools/registry.ts#availableToolsForState` | yes | fish tools have no `available`/`prerequisite`; phase only |
| `tools/registry.ts#exportToolSchemas` | yes | provider view; `sell_fish` lacks `quantityLb` |
| `tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | yes | per-tool raw keys; `sell_fish` includes `quantityLb`, filtered out later |
| `runner/dispatcher.ts#invokeTool` | yes | guard chain → validation → handler → invariants |
| `engine/animal-enterprises.ts#buildFishPond` | yes | `build_fish_pond` |
| `engine/animal-enterprises.ts#stockFishPond` | yes | `stock_fish_pond` |
| `engine/animal-enterprises.ts#careForFishPond` | yes | `manage_fish_pond` action care |
| `engine/animal-enterprises.ts#fishPondStatus` | yes | status tool, observation, alerts |
| `engine/animal-enterprises.ts#advanceAquacultureNight` | yes | `systems.ts:116-126` via the aquaculture TickSystem |
| `engine/systems.ts#createStandardSystems` | yes | pushes `createAquacultureSystem()` |
| `engine/systems.ts#standardSystemNames` | yes | includes `aquaculture` |
| `engine/tick.ts#runTick` | yes | runs systems in canonical order with `completedClock` |
| `runner/dispatcher.ts#createSession` | yes | builds `createStandardSystems(systemOptions)` and `expectedSystems` |
| `engine/animal-enterprises.ts#createFishHarvestWorkOrder` | yes | `create_fish_harvest_work_order` and the harvest wrapper |
| `engine/animal-enterprises.ts#harvestFishPond` | yes | only caller is the `harvest_fish_pond` wrapper |
| `engine/scheduler/work-orders.ts#createWorkOrder` | yes | books the proposed fish order |
| `engine/scheduler/index.ts#runScheduler` | yes | progresses/completes the order; fish settlement skipped at 2671-2706 |
| `tools/registry/scheduler.ts#schedulerToolEntries` | yes | `activate_work_order`, `start_work_order`, pause/resume |
| `engine/animal-enterprises.ts#sellFish` | yes | `sell_fish` wrapper |
| `engine/storage-logistics.ts#consumeInventoryQuantity` | yes | **not** used by `sellFish`; the fish path hand-rolls partial lot consumption at 1587-1632 |
| `engine/ledger.ts#postLedgerEntry` | yes | every pond posting |
| `engine/animal-enterprises.ts#fishGrade` | yes | harvest grade from health |
| `engine/active-domains.ts#activeDomains` | yes | activates `aquaculture` on pond count |
| `engine/active-domains.ts#domainCapabilityMap` | yes | enabled/present row for aquaculture |
| `engine/state/types.ts#ExtendedSystemsState` | yes | augmented with `aquaculture?` in `animal-enterprises.ts:244-248` |
| `engine/state/invariants-extra.ts#assertExpansionState` | yes | pond cap, unique ids, fingerling cap, bounds at 222-257 |
| `engine/state/invariants.ts#assertStateInvariants` | yes | hub calls the expansion checks |
| `engine/observe.ts#buildObservation` | yes | observation entry point |
| `engine/observe-views.ts#buildObservationTail` | yes | pond block at 5380-5410 |
| `engine/scoring.ts#scoreFarmRun` | yes | opening/terminal NAV |
| `engine/scoring.ts#computeDetailedNav` | yes | per-lot/head breakdown |
| `engine/state/nav.ts#detailedNavSync` | yes | delegates to `computeDetailedNav` |
| `catalog/provisional.ts#PROVISIONAL_REGISTER` | yes | `fish-cents-per-lb` = 500, ±15%, owner animal-enterprises |
| `catalog/data/products/livestock.json` | yes | **no fish product row** |
| `catalog/data/products/manifest.json` | yes | no fish category/index entry |
| `engine/animal-enterprises.ts#FISH_CENTS_PER_LB` | yes | fallback 500; catalog is the runtime authority |

## Claim-to-evidence map

| Claim in this report | Evidence |
|---|---|
| Harvest order cannot activate | source: `machine-capability.ts:522-560,830-993,974-992`; `registry-work-order-activation.ts:921-940`; no `fish` crop scope in `equipment.json`; `harvestFishPond` active gate 1309-1327 |
| Scheduler completes fish order without harvest | source: `scheduler/index.ts:2583-2706`; `crop-operations.ts:1656-1665` |
| Pond structure sellable while pond lives | source: `structures.ts:51-172` has no aquaculture check; `sell_structure` 191-284; build structure 1182-1192 |
| Build/sale ledger mismatch | source: build debits `equipment` 1166-1169; sale credits `structures` 270-284 |
| Repair is 10×/acre, 400× at 40 acres | source: `POND_CAPITAL_CENTS_PER_ACRE=400000`, `POND_REPAIR_CENTS_PER_POINT=400`; basis/100 per point = 4,000/acre |
| Refusal codes become `HARNESS_ERROR` | source: `tool-codes.ts` has only `POND_NOT_STOCKED`; `dispatcher.ts:1575-1587` |
| `sell_fish` schema lacks `quantityLb` | source: `registry.ts:392-465`; `input-schema-fallbacks.ts:1401-1420`; committed `docs/reference/tools/markets-18.json` |
| `sell_fish` ignores `lotId` | source: `animal-enterprises.ts:1548-1552,1587-1632`; `crop-animal-expansion.ts:666-687`; F14-04 notes |
| Harvest keeps stocking stamps | source: `animal-enterprises.ts:1389-1412` destructuring; season gate 431-441 |
| Stocking cost stranded | source: `stockFishPond` ledger 1242-1245; no harvest ledger; `sellFish` 1633-1640 |
| Harvest clears condition mirror | source: `animal-enterprises.ts:1402`; `fishPondStatus` 409 |
| No pond removal path | source: no matching tool name anywhere in `src/`; only structure exit `sell_structure` |
| Care bypasses cash | source: `aerateFishPond` 581-585, `treatFishPond` 643-647, `careForFishPond` 1489-1493 have no cash check |
| `manage_fish_pond` schema hides `ration`/`points` | source: exported schema (registry evaluation) and `mutationToolArgKeys`; raw table has `ration` only |
| Care needs a hired worker | source: worker lookup 571-580, 633-642, 1472-1481 |
| Pond water bypasses the water budget | source: `pondDroughtSeverity` 443-450, `pondWaterSupplyL` 452-497 vs `water-rights.ts:359-402` |
| Preview says buildable on leased field | source: `w3-read-tools.ts:108-132`; build ownership 1113-1122 |
| Advance tool is a preview | source: `crop-animal-expansion.ts:809-842` |
| Mass-mortality branch unreachable | source: mortality `0.005×(1+stress)` at 907, `POND_MASS_MORTALITY_SHARE=0.5` at 132 |
| Dead-lot guard not state-backed | source: no producer of grade `dead`; comment 1057-1060; guard 1570-1583 |
| Grade-C doc drift | source: `FISH_GRADE_MULTIPLIER.C=0.85`; `animal-enterprises-fish-grade.test.ts`; `lat.md/livestock-systems.md:135` |
| No committed fish-cycle anchor | committed artifact: `scripted-year-baseline.json` `mechanicScenarios` contain no fish scenario |
| Generic baseline unprofitable | committed artifact: seeds 1/2/3, terminal NAV 12,064,668 / 7,602,436 / 18,512,657 vs 35,110,638 opening, `harvestedCropLots: 0` |
| Opening state is one leased 40-acre field, 10M cash, 5M line | source: `scenario.ts:82-83,576-584,707-728,767-816` |

## What could not be verified and why

- **Dispatcher success of any fish call** - no fixed-seed public-dispatcher probe was authorised. Statements such as "build works once funded" are source-derived from the entry, handler and gates; they are not runtime-proved.
- **Harvest activation on the wire** - the refusal is derived from the shared `machineCapabilityVerdict`; no session was created to observe the envelope.
- **Seed-specific survival, revenue and terminal NAV** - no seed was dispatched and there is no committed fish-cycle artifact. The economics are bounds from published constants.
- **The current committed fish tests** - not run. Read-only inspection shows they build 1-2 acre ponds on the 40-acre opening field (`crop-animal-expansion.test.ts:424,675-679`; `animals-fish-pond.test.ts:98`) and force `status:'active'` (`crop-animal-expansion.test.ts:100-109,718`; `animals-fish-pond.test.ts:86-93,401,417`), so they contradict current build rules and bypass the activation blocker. They are dated artifacts, not current readiness evidence.
- **The `sell_fish` runtime arg acceptance** - the dispatch validation schema is broad and would accept `quantityLb`, but the provider-visible schema does not declare it. Whether a model sends an undeclared key is a runtime question not tested here.

## Reviewer re-checks (read-only)

```sh
# harvest activation blocker
grep -n "cropScopedOperation\|no capable harvest implement\|headerCompatibilityForCrop" src/farmbench/engine/scheduler/machine-capability.ts
grep -n "machineCapabilityVerdict" src/farmbench/tools/registry-work-order-activation.ts src/farmbench/engine/scheduler/index.ts
grep -in "fish" src/farmbench/catalog/data/equipment.json   # no crop scope covers fish

# scheduler completion gap
sed -n 2583,2706p src/farmbench/engine/scheduler/index.ts
grep -n "order.operation !== 'till'" -A10 src/farmbench/engine/crop-operations.ts

# structure sale / repair
grep -n "function structureInUse" -A125 src/farmbench/tools/registry/structures.ts
grep -n "POND_CAPITAL_CENTS_PER_ACRE\|POND_REPAIR_CENTS_PER_POINT" src/farmbench/engine/animal-enterprises.ts
grep -n "accountId: 'equipment'" -A4 src/farmbench/engine/animal-enterprises.ts
grep -n "accountId: 'structures'" -A4 src/farmbench/tools/registry/structures.ts

# unregistered refusal codes
grep -n "POND_NOT_STOCKED" src/farmbench/tools/tool-codes.ts
for c in POND_LIMIT_REACHED FIELD_NOT_OWNED FIELD_ALREADY_PONDED FINGERLING_CAP_EXCEEDED WORK_ORDER_REQUIRED WORK_ORDER_NOT_ACTIVE NO_SURVIVORS ALREADY_CARED ALREADY_AERATED ALREADY_TREATED NOTHING_TO_REPAIR DEAD_FISH_NOT_SALEABLE UNSOUND_LOT RESIDUE_HOLD_ACTIVE; do grep -c "'$c'" src/farmbench/tools/tool-codes.ts; done

# sell_fish schema surface
sed -n 392,465p src/farmbench/tools/registry.ts
python3 -c "import json;t=json.load(open('src/farmbench/tools/input-schema-fallbacks.json'))['tools'];print({k:t[k] for k in t if 'fish' in k})"
python3 -c "import json;d=json.load(open('docs/reference/tools/markets-18.json'));print([x for x in json.dumps(d).split('sell_fish') if x][:1])"

# stocking stamps survive harvest
sed -n 1383,1446p src/farmbench/engine/animal-enterprises.ts
sed -n 426,441p src/farmbench/engine/animal-enterprises.ts

# water authority
sed -n 443,497p src/farmbench/engine/animal-enterprises.ts
grep -n "droughtSeverityForState\|wellCapacityMm" src/farmbench/engine/water-rights.ts

# canonical opening and tick registration
grep -n "STARTING_CASH_CENTS\|OPERATING_LINE_CENTS\|tenure: 'leased'" src/farmbench/engine/scenario.ts
grep -n "aquaculture" src/farmbench/engine/systems.ts src/farmbench/engine/tick.ts

# committed reference evidence
python3 -c "import json;b=json.load(open('docs/reference/scripted-year-baseline.json'));print([(a['seed'],a['terminalNavCents'],a['harvestedCropLots']) for a in b['attempts']]);print([m['scenario'] for m in b['mechanicScenarios']])"
```
