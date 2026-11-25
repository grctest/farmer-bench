# Stage 3 — Mycotoxin risk

The prompt suspects `mycotoxinRiskIndex` is computed and displayed but never reaches grading. In current source it has four production callers, including the `sell_spot` path that maps a high score to `sample` grade, and its threshold is reachable inside the catalog wet-holding window. v1 F-01 is resolved.

## What works

- Definition: `mycotoxinRiskIndex` (`src/farmbench/engine/drying.ts:539-558`) returns `min(100, max(0, (moisture−14) × (temp−10) × hours × 0.02))`; `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD = 50` and `MYCOTOXIN_RISK_COEFFICIENT = 0.02` at `:532-536`.
- Live callers: `src/farmbench/engine/bin-entry.ts:51` (wet-bin admission), `src/farmbench/engine/observe-views.ts:340` (observation), `src/farmbench/tools/registry/logistics.ts:1023` (elevator decision) and `src/farmbench/tools/registry/markets-tool-sell-spot.ts:386` (sale grading). [[lat.md/crops#Yield and harvest]]
- Sale effect: `sell_spot` computes `mycotoxinSuspect = mycotoxinRisk >= 50` and sets `effectiveGrade = 'sample'`, passing `grade: 'sample'` into `settledLotPriceCents` (`:389-427`).
- Reachability: `wetHoldingClockAtHarvest` (`src/farmbench/engine/drying.ts:580-612`) stamps a clock from the catalog's conservative minimum (e.g. 24 h, `src/farmbench/tools/registry/storage.ts:1274`) and hours advance nightly (`storage-logistics.ts:293-315`); catalog bands reach 48 h (`src/farmbench/catalog/data/grain-handling.json:18-20`), at which 20% moisture/20 °C yields 57.6 ≥ 50. Very wet lots cross the threshold sooner.

## What is broken or missing for an AI agent

- `sell_spot` uses a **fixed 20 °C** grain temperature (`markets-tool-sell-spot.ts:388`) rather than the lot's actual storage temperature, so risk is overstated for cool-held grain and understated for warm bins; an agent cannot act on real temperature.
- **F-02 (shared with stage 4):** reaching `sample` does not guarantee a lower cash price if the lot's `premiumSignalled` book value sits above the market quote.

## How to fix

- Carry a per-lot grain temperature (or resolved bin temperature) through storage and pass it to `mycotoxinRiskIndex` in `sell_spot` and `logistics.ts:1023` instead of the ambient constant.
- Pair the risk wiring with the `premiumSignalled` fix in stage 4 so sample grade always realizes the 15% haircut.

## Evidence

Source-verified: `drying.ts:532-558,580-612`; `bin-entry.ts:51`; `observe-views.ts:340`; `logistics.ts:1023`; `markets-tool-sell-spot.ts:386-427`; `storage.ts:1274`; `storage-logistics.ts:293-315`; `grain-handling.json:18-20`. Runtime probe unavailable (EIO), see folder README.
