# Stage 1 — Orientation (bin/silo inventory and condition)

## Intended behavior (design)

An agent should be able to see, before it acts, what bins/silos exist, their condition and prep state, how full they are, and the wet-holding clocks on the grain inside them. `lat.md/crop-operations#Crop operations#Hauling and storage` binds prep and spoilage to `src/farmbench/engine/storage-logistics.ts`; `lat.md/land-water#Land, leases, and water#Farm utilities` says `INFRASTRUCTURE_ASSET_KINDS` now includes silos and grain bins; `lat.md/tools#Agent tools#Observations` says `buildObservation` projects farm truth into one compact view.

## What works now

- `get_inventory` (`src/farmbench/tools/registry/observe.ts:333-357`, probe `OK`) returns raw lots including `storageStructureId`, `moisturePct`, `wetHoldingHours`, `wetHoldingLimitHours`, `grade` and `storageQuality`. After a restored-state probe the wet lot showed `wetHoldingHours` 0→24→48→72 and `storageStructureId:'grain_bin_hopper'`. Fill levels (occupied bushels per bin) are derivable by summing lot quantities (`storedQuantityInStructure`, `src/farmbench/engine/storage-logistics.ts:101-111`).
- `get_infrastructure_status` (`src/farmbench/tools/registry/infrastructure.ts:150-162`, probe `OK`) lists grain_bin/silo records with `conditionPct`, `dueDay`, `failed`, `repairCostCents`.
- The canonical opening does define one bushel structure: `grain_bin_hopper`, 1,000 bu (`src/farmbench/engine/scenario.ts:48-55`), plus other non-grain structures.
- `activeDomains` reports a `storage` domain whenever `state.structures` is non-empty (`src/farmbench/engine/active-domains.ts:22-23,74-77`).

## What is broken / missing now

- **BS-03 (Medium): bin prep state is write-only.** `lastBinPrepYearIndex`, `lastBinPrepDay` and `binBaited` are written by `prep_bin` (`src/farmbench/tools/registry/storage.ts:341-352`) and read only by `binPrepSpoilageMultiplier` (`src/farmbench/engine/storage-logistics.ts:38-75`). There is no `get_storage_status`/`get_structures` tool (401-tool discovery probe), `buildObservation`'s `Observation` interface (`src/farmbench/engine/observe.ts:440-588`) has no `storage`/`structures` slice, and `get_farm` is not a registered tool (probe `UNKNOWN_TOOL`). An agent cannot confirm whether a bin is prepped, when it was prepped, or whether it is baited — it must blindly trust its own `prep_bin` result.
- **Dormant infrastructure inventory:** the canonical opening sets only `extendedSystems.wellbeing` (`src/farmbench/engine/scenario.ts:440-449`); no grain_bin/silo infrastructure assets are seeded, so `get_infrastructure_status` returns `[]` on a fresh seed-1 run (separate from the probe where an asset was injected).
- No storage-related profit lever is advertised: `visibleProfitOpportunities` only offers root-crop storage (`src/farmbench/engine/profit-opportunities.ts:58-63`), not bin prep or conditioning.

## Exact fixes

1. Add a read-only `get_storage_status` tool in `src/farmbench/tools/registry/storage.ts` returning, per structure: `id`, `capacity`, `capacityUnit`, `occupiedBu` (`storedQuantityInStructure`), `lastBinPrepYearIndex`/`lastBinPrepDay`/`binBaited`, `binPrepSpoilageMultiplier(structure, clock)`, and each resident lot's `moisturePct`/`wetHoldingHours`/`wetHoldingLimitHours`/`grade`.
2. Add a compact `storage` slice to `Observation` (`src/farmbench/engine/observe.ts:440-588`) so prep freshness, fill and holding risk reach the agent without a dedicated call.
3. Seed grain_bin/silo records into the canonical opening (`src/farmbench/engine/scenario.ts:407-455`) using `addInfrastructureAsset`, so the failure/shrink path (stage 5) is live from day 1.
4. Add a `condition grain storage` opportunity in `src/farmbench/engine/profit-opportunities.ts` naming `manage_storage` / `prep_bin`.
