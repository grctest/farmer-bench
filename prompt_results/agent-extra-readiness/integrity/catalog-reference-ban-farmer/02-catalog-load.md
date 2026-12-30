# 02 — Catalog load

**Question:** trace `hashCatalogBundle` to confirm a bundle has a stable identity independent of state.

**Evidence class:** `runtime-probed` (`seed 1`) + `source-verified`.

## Live-caller chain

- `src/farmbench/catalog/loader.ts#hashCatalogBundle` is defined at
  `loader.ts:510` and called from:
  - `src/farmbench/catalog/loader.ts#buildCatalogBundle` (`loader.ts:505`) — every
    assembled bundle gets `hash = hashCatalogBundle(bundle)`;
  - `src/farmbench/catalog/loader.ts#loadCatalogBundle` (`loader.ts:236`) — the
    process cache is re-validated against the stored hash before reuse;
  - `src/farmbench/runner/difficulty.ts:187` — the difficulty slice is re-hashed;
  - exported through `src/farmbench/public/catalog.ts:72` and
    `src/farmbench/api-manifest.json:617`.
- `catalogFingerprint` (`loader.ts`) hashes sorted path, mtime, size and content,
  so an edited catalog file invalidates the cache and produces a new bundle
  (`lat.md/design-decisions.md` records the same contract).
- The hash covers all 32 `CatalogBundle` tables listed in
  `src/farmbench/catalog/loader.ts#CatalogBundle` (`loader.ts:97-132`) — calendar,
  crops, products, equipment, parcels, animals, markets, certifications,
  community, labour, apiary, finance, lender, grainHandling, events, documents,
  realism, sensors, varieties, water, landAuctions, plus the optional
  runModes/negotiation/options/competitors/humanBaselines/climate/
  managementZones/genetics/ecosystemMarkets/supplyShocks/chains. Register
  provenance is deliberately excluded and published as a separate
  `catalogProvenanceHash` (`loader.ts:136-147`) so a citation edit does not
  invalidate a run's catalog hash.
- The bundle is deep-frozen at load (`freezeCatalogBundle`, `loader.ts:197-213`),
  so no engine path can mutate a loaded catalog in place.

## Seed-1 probe

```
bun /tmp/catprobe/probe1.ts
```

| Check | Observed |
|---|---|
| `loadCatalogBundle()` hash | `052868c43673bf6fa70c8438ccbfe40526120245fe426cfc2dbd82403fa67822` |
| same hash after `clearCatalogCache()` + reload | equal (`hashStableAcrossReload: true`) |
| `hashCatalogBundle(bundle) === bundle.hash` | true |
| `createRun({seed:'1'}).catalogHash === bundle.hash` | true |

Content-binding check (probe 6): editing `crops.crops[0].base_price.amount_cents`
(15000 → 20000) and a market channel premium (2 → 32) and recomputing yields
`dd428f57a96be29d18a87a64ee05b23ad39bbb621474aa95400a5498b4d9d083`
— different from the recorded hash.

## What works

- The catalog has a stable, content-derived identity that is independent of
  state and of object key insertion order (`canonicalHash` sorts keys).
- The hash is bound to a run at creation (`src/farmbench/engine/facade.ts`
  `createRun` sets `catalogHash: catalog.hash`) and persisted in run metadata
  (`src/farmbench/persistence/run-manifest.ts:31`, `run-store.ts:395`).

## What is missing / notes

- The bundle hash does not cover the catalog **provenance register**
  (`catalogProvenanceHash` is additive and optional). This is documented intent,
  not a leak; grep of the reference artifact shows it is also not recorded on the
  published year artifact — see `07-long-season-check.md`.

## Status

- Runtime probe: performed (seed 1, 1.4 s + 26 s edit probe)
- Outcome: **works** — stable, content-bound, frozen bundle identity
