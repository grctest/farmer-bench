# Stage 4 - Enterprise addition: does a purchase grow `activeDomains` from real state?

## Design intent

`lat.md/state-model.md#Active domains` and `lat.md/catalog-domains.md`: an
enterprise activation draws on the catalog and must be a real state write, not a
flag. The agent drives it through the public tool surface.

## What the code does (live paths)

| Activation | Tool | Handler / state write |
|---|---|---|
| Livestock | `buy_livestock` (`src/farmbench/tools/livestock/livestock.ts:106`) | `buyLivestock` in `src/farmbench/tools/livestock/registry-livestock-sales.ts:1854` (dairy wrapper `registry-livestock.ts:3437`); appends a herd |
| Apiary | `manage_bees action=establish` (`apiary.ts:42-58`) | `src/farmbench/tools/livestock/registry-livestock-bees.ts:273-345`: capacity check, cash check, `allocateColonyId`, ledger pair, `apiary: [...state.apiary, apiary]` |
| Machinery | `buy_machine` (`src/farmbench/tools/registry/machinery.ts:848`) | `buyMachine` (`src/farmbench/engine/equipment-acquisition.ts:53-79`) appends to `machinery.machines` |
| Storage | `build_structure` (`src/farmbench/tools/registry/structures.ts:345`) | structure append |
| Aquaculture | `build_fish_pond` (`src/farmbench/tools/registry/crop-animal-expansion.ts:475-505`) | `buildFishPond` (`src/farmbench/engine/animal-enterprises.ts:1098`) appends a pond |
| Manure | `file_report` MMP filing (`src/farmbench/tools/registry/compliance.ts:503-509`) | `fileManureManagementPlan` (`compliance.ts:65`) sets `initialFiledAt` (`:229-235`) |

`buy_livestock` is ungated by domain (no `prerequisite` on its entry) and rejects
`species: bees` with `USE_APIARY_TOOL` pointing at `manage_bees establish`
(`registry-livestock-sales.ts:1870-1878`), so the bee path is explicit.

## What works

Every growth path is a genuine mutation of the array/seam that `activeDomains`
reads, followed by the next observation recomputing the set. The mutation is
observable to the agent through `get_observation` (`observe.ts:3668`), and through
tool results that name the created entity. No path sets a config flag.

## What is broken or missing

- No runtime artifact in this audit proves the post-purchase observation; the
  claim is source-derived (not re-probed).
- Discoverability gap for apiary (F3, see stage 1): the opportunity surface only
  lists bee work after a colony exists.
- `retire_enterprise` (`src/farmbench/tools/registry/diversification.ts:644-729`)
  can shrink the set again (livestock/apiary cleared), which is consistent with
  presence-derivation but means "growth" is not monotonic; nothing in the docs
  promises monotonicity, but a stage report should note it.

## How to fix

Nothing required for the mutation path itself. Add the bootstrap opportunity (F3)
and, for evidence, a fixed-seed probe that buys a colony and compares
`get_observation.domains` before/after (see stage 8).

## Runtime status

Not re-probed.
