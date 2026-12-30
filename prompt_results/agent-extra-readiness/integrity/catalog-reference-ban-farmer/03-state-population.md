# 03 — State population

**Question:** do tools that copy catalog data into state store only ids, never object references?

**Evidence class:** `runtime-probed` (`seed 1`) + `source-verified`.

## Where catalog data enters state

| Writer | Catalog source | Shape stored | Guard |
|---|---|---|---|
| Opening state | `catalog.crops`, `parcels`, `animals`, … | ids and scalar copies (`exactOptionalPropertyTypes`) | `createRun` → `assertNoCatalogReferences` (`facade.ts:222`) |
| `buy_livestock` (`registry-livestock-sales.ts`) | `reference_animals[].epds` | `detachCatalogReferences(...epds, context?.catalog)` at `registry-livestock-sales.ts:2443` | dispatcher commit guard (`dispatcher.ts:1665`) |
| `breed_livestock` (`registry-livestock-husbandry.ts`) | `catalog_sire.epds` | `detachCatalogReferences(catalogSire.epds, context?.catalog)` at `registry-livestock-husbandry.ts:648` | dispatcher commit guard |
| phase tick (`endPhase`) | events/crops/markets systems | records built from catalog leaves, then `detachCatalogReferences(runTick(...), run.catalog)` (`facade.ts:343`) | `assertNoCatalogReferences` after detach (`facade.ts:349`) |

`src/farmbench/engine/state/catalog-reference.ts#detachCatalogReferences` is
therefore the only sanctioned way for a productive system to copy a catalog
leaf: it `structuredClone`s the shared object and records content markers so the
clone is not re-flagged after a snapshot reload.

## Seed-1 probe

```
bun /tmp/catprobe/probe1.ts   # createRun -> createSession -> buy_livestock -> 11 phases
```

| Step | `sharedCatalogReferences(state, catalog)` |
|---|---|
| opening run (`createRun`, seed 1) | 0 |
| after `buy_livestock({speciesId:'dairy_cow', head:10})` (`code: OK`) | 0 |
| after 4 dispatcher phases (day 2) | 0 |
| after JSON round-trip of a day-4 state | 0 |

`probe4`/`probe5` repeated the same trajectory to day 4 with the same result
(`sharedRefsAfterPhases: 0`).

The 3-registered handler integrity tests
(`tests/unit/livestock-purchase-catalog-detach.test.ts`,
`tests/unit/livestock-breed-catalog-detach.test.ts`) assert the same property at
the tool boundary.

## What works

- Catalog data copied into state is either a scalar, an id string, or a detached
  clone. No live alias is written by any path probed.

## What is missing / notes

- `detachCatalogReferences` is a per-call defence; a new tool that copies a
  catalog leaf without calling it will be caught only by the dispatcher guard
  (which is what makes the guard necessary rather than advisory).
- Reference-leak sweep: no `state` type field was found that is typed to a
  catalog interface (`CropDefinition`, `MarketCatalog`, …) — `FarmState` is built
  from `src/farmbench/engine/state/*.ts` seam shapes, all primitives/records.

## Status

- Runtime probe: performed (seed 1)
- Outcome: **works** — 0 shared object references after catalog-derived writes
