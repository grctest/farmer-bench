# Stage 2 · Product existence

**Lens question:** is every documented animal product in the catalog and
reachable by a public sale tool? A documented-but-missing product is a finding.

## The product map

Catalogued livestock products (`src/farmbench/catalog/data/products/livestock.json`)
and the species that produce them (`animals.json`):

| Product | Catalog price | Species / source | Public sale tool(s) |
|---------|---------------|------------------|---------------------|
| `wool` | 113 c/lb | sheep | `sell_product`, `sell_direct` |
| `lamb` | 180 c/lb | sheep | `sell_product`, `sell_direct`, `send_to_processing` |
| `pork` | 75 c/lb (live) | swine | `sell_product`, `sell_direct`, `send_to_processing` |
| `graded-carcass` | 210 c/lb | feedlot | `process_livestock`→`sell_product`, `send_to_processing` |
| `meat-chicken` | 130 c/lb | broiler | `process_livestock`→`sell_product`, `send_to_processing` |
| `cull-cow` | 140,000 c/head | dairy, beef | `process_livestock`→`sell_product`, `send_to_processing`, `cull_livestock` |
| `spent-hens` | 150 c/head | layer | `process_livestock`→`sell_product`, `send_to_processing` |
| `honey_extracted` | 500 c/lb | apiary | `sell_product`, `sell_direct` |
| `milk` | 42 c/lb | dairy | `sell_product` |
| `eggs` | 320 c/dozen | layer | `sell_product` |
| `fish` | **not in the product catalog** | fish pond | `sell_fish` only |

Every product named by a species row resolves except `pollination` (a service,
not a good) and `fish`.

## What works

- Wool, lamb, pork, graded-carcass, meat-chicken, cull-cow and spent-hens all
  have catalog rows and at least one registered sale tool.
- `sell_product` rejects an unknown product with `UNKNOWN_ID`
  (registry-livestock-sales.ts:534) rather than settling cash for nothing.
- The sole fish outlet is registered and phase-available (`sell_fish`,
  crop-animal-expansion.ts:660, phase `M/A/E`).

## What is broken or missing

### F-07 (medium) · `fish` is not a catalog product; only a bespoke outlet can sell it

`fish` has no row in any product catalog:

```
grep -rn '"id": "fish"' src/farmbench/catalog/data/  -> no output
```

Consequences traced through live callers:
- `sell_product` looks the product up in the catalog and returns `UNKNOWN_ID`
  for fish (registry-livestock-sales.ts:531-536).
- `speciesForLivestockProduct('fish')` returns `null`
  (registry-livestock-sales.ts:143-170), so `sell_direct` does not treat a fish
  lot as a livestock product and routes it down the crop path, where the market
  price is 0.
- Fish lots therefore have no welfare multiplier, no certification stage and no
  buyer-standing effect; the only settlement is `sellFish` → `sell_fish`
  (animal-enterprises.ts:1548, crop-animal-expansion.ts:660).
- The price authority is the provisional register row `fish-cents-per-lb`
  (catalog/provisional.ts:829) plus the `FISH_CENTS_PER_LB` fallback, not the
  product catalog.

**Fix:** add a `fish` product row (category `livestock`, `lb`, 500 cents) to
`catalog/data/products/livestock.json`, extend `speciesForLivestockProduct` or
`NON_ANIMAL_LIVESTOCK_PRODUCTS` for it, and keep `sell_fish` as the pond-specific
outlet or fold it into `sell_product`.

### F-09 (medium) · `sell_product` is gated on a live herd, not on product inventory

`src/farmbench/tools/registry.ts#LIVESTOCK_ONLY_TOOLS` (line 1041) contains
`sell_product` and `send_to_processing`; `availableToolsForState` (line 1054)
admits them only when `hasDomain(state, 'livestock')` (a non-empty herd) or, for
`sell_product`, value-added inventory.

Seed-1 probe over `availableToolsForState`:

```
with opening herd: [sell_product, send_to_processing, sell_direct, shear_wool, sell_fish]
no herds:          [sell_direct, shear_wool, sell_fish]
wool lot, no herds:[sell_direct, shear_wool, sell_fish]
```

A wool (or honey) lot outlives its herd, but the primary product outlet disappears;
only `sell_direct` remains, and only for a direct channel. `shear_wool` stays
advertised with no herd at all.

**Fix:** admit `sell_product` when any livestock-product inventory lot exists,
not only when a herd or value-added line does.

## Evidence

- `src/farmbench/catalog/data/products/livestock.json` (wool row line 83),
  `src/farmbench/catalog/data/animals/animals.json`
- `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`,
  `#speciesForLivestockProduct`, `#NON_ANIMAL_LIVESTOCK_PRODUCTS`
- `src/farmbench/engine/animal-enterprises.ts#CULL_PRODUCT_BY_SPECIES`
- `src/farmbench/tools/registry.ts#LIVESTOCK_ONLY_TOOLS`, `#availableToolsForState`
- Probe: seed 1, `/tmp/opencode/probe-availability.ts`.
