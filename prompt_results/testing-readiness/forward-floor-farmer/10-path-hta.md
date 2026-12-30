# Forward-contract path: hta

## Path covered

- Tool: `sign_marketing_contract { type: 'hta' }` — `src/farmbench/tools/registry/markets.ts` (line 862) → `signForwardContract`.
- Price: spot at signing (`contract.htaPriced` is false); may later be locked via `price_hta`.
- `floorPriceCentsPerUnit` and `basisCentsPerUnit` are unused by this type and are echoed in `ignoredArgs`.

## Relevant docs

- `lat.md/events-markets.md#Contracts and futures` — HTA pricing and `price_hta` one-shot lock.
- `lat.md/marketing-channels.md#Forward contracts and collections` — HTA lock fee band and signal behaviour.

## Observed behaviour (seed 1)

- `sign_marketing_contract { type: 'hta', qty: 100, deliveryDay: 10, floorPriceCentsPerUnit: 999999, basisCentsPerUnit: 9999 }` → `OK`, `priceCentsPerUnit: 460` (spot), `ignoredArgs: ['floorPriceCentsPerUnit','basisCentsPerUnit']`.
- The stored contract carries `pricingVariant: 'hta'` and no floor/basis; the forged values do not enter the contract.
- `floor`/`basis` are not consumed by the HTA path; the engine term (spot until priced) is applied.

## Rejection codes

- No rejection: the forged floor/basis are ignored and echoed.
- (Not probed in this pass: `price_hta` one-shot lock and its fee band; no forged-term behaviour found in source.)

## Score effects

- Signing: no cash movement; no receivable.
- The HTA fee band is only charged if/when `price_hta` is invoked.

## Status

- Evidence class: `runtime-probed` + `source-verified`
- Outcome: **PASS** for forged-term rejection/disclosure on the signing path.
