# Stage 7 - Public sale: engine-derived quote and caller-price rejection

## What the loop needs

The honey sale must be reachable, price from engine state, and ignore caller price/grade/band claims.

## Source trace

- `sellLivestockProduct` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:477`) via `sell_product` (`src/farmbench/tools/registry/markets.ts:1049`) and `sell_direct` (`src/farmbench/tools/registry/market-channels.ts:1018`).
- Base quote: catalog `honey_extracted` price -> `settledLotPriceCents` with `productGrade = worstGrade([settledLotGrade, apiaryHoneyGrade])` (663-693).
- Honey stage: `honeyGate.priceMultiplier` from the state-derived band (1241).
- Caller price keys are ignored and echoed (`193-201`, `488-490`, `1573-1575`); caller band/premium is not read at all.
- Honey also passes the apiary residue/withdrawal block before pricing (`markets.ts:977-991`, `market-channels.ts:961-976`; `apiarySaleBlocked`).

## What works

The price is fully state-derived and the caller cannot set it. Capacity and suspension are enforced. Residue violations block or suspend rather than being laundered through a direct channel.

## What is broken or missing

- The empty-band premium bug (F-20-01) underpays new farms by the reliable-band premium.
- The sale result does not echo the buyer band or capacity, only the gate multiplier (`1583`), making reconciliation harder.

## Fix

Echo `buyerBand`, `channelCapacityLb` and `premiumPct` in the result; fix F-20-01.
