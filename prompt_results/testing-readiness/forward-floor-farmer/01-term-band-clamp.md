# 01 - Term band clamp

## Intent (docs)

`lat.md/marketing-channels.md#Forward contracts and collections`: `signForwardContract`
clamps caller floors and basis spreads to `FORWARD_TERM_BANDS` and reports ignored
arguments, so a caller cannot set an unbounded payable price.
`lat.md/enterprise-economics.md#Options and negotiation` names the calibrated term bands.
`lat.md/tool-domains.md#Argument normalization` describes the alias boundary.

## Source truth

- `src/farmbench/engine/calibrated-finance.ts#FORWARD_TERM_BANDS` (lines 55-58) is the only
  declaration: `{ floorBandBps: 1000, basisMaxAbsCentsPerBu: 50 }`. A repository search
  finds no second band table.
- `src/farmbench/engine/marketing-contracts.ts#signForwardContract` (lines 560-609):
  - `min_price`: `halfWidth = round(offer * 1000 / 10000)`; the caller floor is clamped to
    `[max(1, offer - halfWidth), offer + halfWidth]`; a clamped value pushes
    `'floorPriceCentsPerUnit'` and `'floor'` into `ignoredArgs`.
  - `basis`: the caller basis is clamped to `[-50, 50]`; a clamped value pushes
    `'basisCentsPerUnit'` and `'basis'` into `ignoredArgs`; the contract stores the bounded
    value.
  - Every other type prices from `forwardOfferPriceCents(spotPrice)` or the spot.
- The tool handler `src/farmbench/tools/registry/markets.ts#sign_marketing_contract`
  (lines 631-675) also echoes floor/basis keys the chosen type never consumes.

## Runtime probe

```
FORWARD_TERM_BANDS: {"floorBandBps":1000,"basisMaxAbsCentsPerBu":50}
```

## Assessment

Pass. The band is a single authority, the clamp is applied before the contract is stored,
and the engine-derived term is what the contract carries. A forged extreme floor or basis
cannot become a locked payable. Low-unit note: the basis band is named per bushel but is
applied to whatever unit the crop quotes in (P32-F2).
