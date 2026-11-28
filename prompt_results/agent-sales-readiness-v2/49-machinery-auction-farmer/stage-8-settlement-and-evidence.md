# Stage 8 — Settlement and evidence

Runtime probes cover the full failure and success branches; the committed lens delta is a proxy.

**Runtime `[RP]` (seed 1).**
- List with reserve 99,999,999c → settle → `sold:false`, `reason:'reserve_not_met'`, cash −7,500c.
- Relist → `OK`, `relistFee:0`, cash unchanged.
- List without reserve → settle → `sold:true`, gross 980,900c, proceeds 936,473c, cash +936,473c, loss 601,989c.
- Fresh session repeat → identical gross/noise (deterministic).

**Committed artifact `[CA]`.** `docs/reference/scripted-year-baseline.json` → `lensCounterfactuals` has `49-machinery-auction-farmer`, seed `3`, `nav`, `deltaCents:349952`, `pass:true`. Transform: `machineLens(... 'machine resale value', SOUND, WORN, ['auctioned','idle'])` at `runner/lifecycle-drivers-environmental.ts:1353-1359` — a proxy over machine resale rather than the auction tools.

**Bottom line.** Auction value flow is fully live and observable through dispatcher probes. Only discovery and ignored-arg reporting remain.
