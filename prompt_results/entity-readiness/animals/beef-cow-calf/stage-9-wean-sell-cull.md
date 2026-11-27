# Stage 9 — Wean, sell or cull, and price by quality (beef cow-calf)

Intent: weaned calf ~250 kg; `open_cow` when open, days open >90 or BCS≤2; cull cow 140,000¢.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| `open_cow` logic | source-verified | `livestock-cohorts.ts#cullClassForHerd:1480-1489`: `open = breeding?.status==='open' || daysOpen>90 || condition<=2`; `monthsLate = min(12, max(0, floor((daysOpen-90)/30)))`. |
| Wean weight | source-verified | `SPECIES_GROWTH_CURVES.beef_cow_calf.weanWeightKg=250`, market 550. |
| Cull price | source-verified | catalog `cull-cow` 140,000¢/head. |
| No caller override | source-verified | sale gate + catalog pricing; ignored price aliases. |

## Works / gaps
Cull class is state-derived as specified. Too-early calf sale forfeits value by weight; too-late wastes feed against FCR 6 (source-derived).

## Fix / regression
Expose `cullClass`/`monthsLate`/`weanReady` in observation. +: open cow → `open_cow` quote; −: bred cow not culled as open.
