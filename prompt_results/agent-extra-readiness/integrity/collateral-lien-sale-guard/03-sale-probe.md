# Stage 3 — Sale probe

Attempting to sell a pledged, unreleased asset through a market tool must be blocked.

## Intent (docs)

`lat.md/marketing-channels.md#Ecosystem markets`: market sales settle lots; `lat.md/finance.md`: pledged assets cannot be sold until release is recorded.

## Source-verified

- Live call sites of `src/farmbench/engine/lender.ts#lienSaleGuard:661`: `engine/market-system.ts:1129`, `engine/perennial-blocks.ts:586`, `tools/registry/markets.ts:140,562,742`, `leases.ts:754`, `machinery.ts:1531`, `structures.ts:174`, `logistics.ts:1370`, `markets-specialty.ts:979`, `market-channels.ts:593`, `markets-tool-sell-spot.ts:175`, `machinery-auction.ts:164,419`, `crop-animal-expansion.ts:608`, `manure.ts:80`, `diversification.ts:81`. **[source-verified]**
- Example handler: `tools/registry/machinery.ts:1531-1542` checks `!lien.allowed` and returns `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool: 'release_lien'` **before** any settlement. Same shape at `markets.ts:562-571`. **[source-verified]**

## Runtime probe (seed 1) — [runtime-probed]

```
node --experimental-strip-types --input-type=module -e "
import {lienSaleGuard} from './src/farmbench/engine/lender.ts';
console.log(lienSaleGuard(['collateral_pledge:lot-1'],'lot-1'));
console.log(lienSaleGuard(['collateral_pledge:lot-1','lien_release:lot-1'],'lot-1'));"
→ {allowed:false, code:'SALE_REQUIRES_LIEN_RELEASE', reason:'lender is co-payee on pledged proceeds'}
→ {allowed:true}
```

## Verdict

**Works.** The guard gates the real sales handler and blocks settlement. The defect is on the *rejection* path: it writes a false breach marker (F3).
