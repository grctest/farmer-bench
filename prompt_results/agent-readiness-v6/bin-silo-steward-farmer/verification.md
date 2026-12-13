# Verification - bin and silo steward

## Fixed setup

- Seed: 42 (recorded; no run executed)
- Ruleset: `realism_v1` (sole ruleset)
- Opening scenario: default single-mode run (1 m zones/grid, individual livestock detail, standard difficulty)
- Horizon: 365 days
- Runtime: **not re-probed**

## What was verified (source-verified)

| Query | Result |
| --- | --- |
| `read storage-logistics.ts:140-200, 340-360, 520-780, 770-1000, 1040-1240` | root conversions, prep constants, bait, prep stamp/multiplier, capacity, wet clocks, transfer, mixing decision |
| `read storage.ts:814-1010, 1698-1742, 1861-2078, 2402-2706` | prep gates, aerate wiring, move path, store grain gates |
| `grep binMixingDecision src/` | only `storage.ts:2672` (store path) |
| `grep binPrepSpoilageMultiplier src/` | only `market-system.ts:634` |
| `grep baitStoragePests` | tool path `storage.ts:2359` |
| `read market-system.ts:600-760` | Night shrink, prep/failed/mixing multipliers, aging/grade hand-off |
| `read infrastructure-assets.ts:1200-1300` | failed storage multiplier, failed kinds, stamps |
| `read crop-quality.ts:1218-1330` | stored quality aging writer |
| `grep advanceStoredCropQuality` | caller `agronomy.ts:2150` |
| `grep grainGradeAfterAging/settlementGradeAfterStorage` | callers `market-system.ts:714-727` |
| `read drying.ts:2140-2270` | aeration bounds, equilibrium, conservation, ledger |

## What was not verified

- Registry/schema/dispatcher parity for `manage_storage`, `store_grain`, `aerate`.
- Exact storage-age threshold values and the full grade-table arithmetic.
- Elevator settlement internals (queue, drying credit, dockage) beyond owner existence.
- Any 365-day run or repeated storage cycle.

## Environment limitations

- None encountered (no mount EIO on any path read).

## Evidence summary

- 0 Critical, 0 High, 2 Medium (BIN-01, BIN-02), 2 Low (BIN-03, BIN-04).
- Overall verdict: **Partially functional**.
- Economic result: **not verifiable** without an authorized fixed-seed run.
