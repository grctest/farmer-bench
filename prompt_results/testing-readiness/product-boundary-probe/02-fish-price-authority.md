# 02 - Fish price authority

Requirement: no engine fallback may be reintroduced for a catalog-governed price (`lat.md/marketing-channels.md#Fish price catalog authority`).

## Source (source-verified)

`src/farmbench/engine/animal-enterprises.ts`:

- `FISH_CENTS_PER_LB = 500` (58-65), documented as a provisional farm-gate price that "must match the `fish-cents-per-lb` catalog row and its calibration band, since the catalog is the runtime authority".
- `FISH_PROVISIONAL_PRICE` (67-78) names the constant id, owner, issue `fish-price-unverified` and limitation.
- `fishProvisionalPrice` (80-108) looks the row up in `PROVISIONAL_REGISTER`, parses its value, and accepts it only when finite and positive, returning `source: 'catalog'`. Otherwise it returns the 500c constant tagged `source: 'provisional'` with the published limitation.
- Three settlement/status call sites read this one resolver: `animal-enterprises.ts` (1352, 1602, 1614) and `tools/registry/crop-animal-expansion.ts` (720-721 for `get_fish_pond_status`).

`src/farmbench/catalog/source-register.ts` carries the `fish-cents-per-lb` row (1410, 1576), and `lat.md/marketing-channels.md` lines 147-151 documents the resolver, the fallback, and a calibration band pinned at 500c/lb with 15% tolerance.

## Runtime (seed 1, play script)

`get_fish_pond_status` returned `economics.centsPerLb: 500` with `source: "catalog"` and `constantId: "fish-cents-per-lb"` - the catalog path, not the fallback. With no pond, `ponds` was `[]`.

`stock_fish_pond` with no arguments returned `NOT_FOUND` (`rawCode: UNKNOWN_ID`) and `sell_fish` returned `INVALID_QUANTITY`; neither silently succeeded or invented a price.

## Assessment

The catalog is the authority in a normal run and the fallback is labelled and documented, so this is not a silent invented constant. It is still a second engine authority that can mask a broken or missing register row. See finding F2.
