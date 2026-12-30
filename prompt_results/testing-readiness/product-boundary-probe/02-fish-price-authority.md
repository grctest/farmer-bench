# Decision boundary 2 — catalog-authoritative fish price

## Prompt requirement

No engine fallback may be reintroduced for a catalog-governed price. The fish price must come from its catalog authority, not from a default literal.

## Docs read

- `lat.md/marketing-channels.md#Fish price catalog authority` (line 153): `PROVISIONAL_REGISTER` carries the `fish-cents-per-lb` row; `fishProvisionalPrice` resolves the row and returns the fallback constant tagged `source: 'provisional'` only when the row is absent or invalid; the literal only applies while the row is absent or invalid.
- `lat.md/validity.md#Publication and validity#Authority evidence` (line 81): the authority map is advisory evidence, not a publication gate; tracked constants are registered as source/calibration authorities.

## Source verified

| Symbol | Location | Behaviour |
|---|---|---|
| `FISH_PRICE_CONSTANT_ID` | `src/farmbench/engine/animal-enterprises.ts:72` | `'fish-cents-per-lb'` |
| `catalogFishCentsPerLb` | `src/farmbench/engine/animal-enterprises.ts:75` | finds the `PROVISIONAL_REGISTER` row, parses a finite price `> 0` |
| `FISH_CENTS_PER_LB` | `src/farmbench/engine/animal-enterprises.ts:91` | `catalogFishCentsPerLb() ?? 500` — **engine literal fallback still present** (F1) |
| `fishProvisionalPrice` | `src/farmbench/engine/animal-enterprises.ts:107` | returns `source: 'catalog'` when both row and parsed price resolve, otherwise `source: 'provisional'` |
| `sellFish` | `src/farmbench/engine/animal-enterprises.ts:1642` | takes only `quantityLb`; settlement per lb uses `fishProvisionalPrice().centsPerLb` (lines 1696, 1708); no caller price parameter |
| `fish-cents-per-lb` row | `src/farmbench/catalog/provisional.ts:892` | value `500`, tolerance 15, owner `animal-enterprises`, issue `fish-price-unverified` |
| source/calibration rows | `src/farmbench/catalog/source-register.ts:1417`, `src/farmbench/validity/calibration.ts:1223` | same constant id; band `min = max = 500`, tolerance 15 |
| `sell_fish` tool | `src/farmbench/tools/registry/crop-animal-expansion.ts:684` | closed schema; only `quantityLb` is read by the handler |
| `get_fish_pond_status` tool | `src/farmbench/tools/registry/crop-animal-expansion.ts:725` | publishes `fishProvisionalPrice()` in `economics` |

## Runtime observations (seed 1)

| Probe | Result | Evidence class |
|---|---|---|
| `fishProvisionalPrice()` (direct) | `{ centsPerLb: 500, source: 'catalog', constantId: 'fish-cents-per-lb', limitation: 'Published provisional aquaculture price … the catalog is the single price authority.' }` | runtime-probed |
| `get_fish_pond_status` | `OK`; `economics.centsPerLb: 500`, `source: 'catalog'`, `constantId: 'fish-cents-per-lb'` | runtime-probed |
| `sell_fish { quantityLb: 10 }` on a 500 c/lb fish lot | `OK`; `revenueCents: 5000` (10 lb × 500 c/lb) | runtime-probed |
| `sell_fish { quantityLb: 10, priceCentsPerLb: 99999, priceCents: 99999, pricePerLb: 99999 }` | `VALIDATION_ERROR` with `must NOT have additional properties`; `ignoredArgs: ['priceCents']`; NAV unchanged | runtime-probed |
| `sell_fish` with no fish lot | `INSUFFICIENT_INVENTORY` (no settlement) | runtime-probed |

## Boundary assessment

- **Normal run is catalog-authoritative.** The shipped catalog row resolves, so every readout and settlement uses `source: 'catalog'` at 500 c/lb; a catalog edit changes the price without a code edit.
- **Caller price is refused.** The handler has no price input and the closed schema rejects price keys before the handler runs. The `ignoredArgs` echo confirms `priceCents` is not authoritative.
- **The fallback literal remains.** `FISH_CENTS_PER_LB = catalogFishCentsPerLb() ?? 500` leaves an engine-side constant that would silently take over if the catalog row were absent or invalid (it would be tagged `source: 'provisional'`, but the price value would still be the engine literal). The docs disclose this decision, so it is not a silent default; it is reported as **F1 (Medium)** because the prompt's check specifies "no engine fallback … for a catalog-governed price". Exact fix in [findings-and-fixes.md](findings-and-fixes.md).
- **No other tax fallback found in the path.** `sellFish` uses the resolver, not the exported literal, at the live settlement calls (lines 1696 and 1708). The literal is only reached through the resolver's fallback branch.

## State changes and score effects

| Action | State change | Cash / NAV |
|---|---|---|
| `sell_fish` 10 lb at catalog price | inventory -10 lb, cash +5,000 c | cash `+5,000` c; NAV `+5,000` c |
| `sell_fish` with caller price args | none | 0 / 0 |
| `get_fish_pond_status` | none (read-only) | 0 / 0 |
| Missing fish lot | none | 0 / 0 |

## Docs-to-code parity

- `lat.md/marketing-channels.md#Fish price catalog authority` accurately describes the catalog-first resolver, the `source` tag, the fallback constant and its 500 c/lb value. The doc is consistent with the code, including the documented fallback.
- No doc claims that the fallback has been removed (it would be inaccurate to do so while line 91 remains).
