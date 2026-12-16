# Findings and fixes - transplant nursery farmer

Resolved items in the prompt (`zoneStandPlanterParity`, `replantRecommended`, flower crops in `TRANSPLANT_CROPS`, health field and population scaling) are not re-reported.

## F102-02 - Zero-health batches are plantable and cold never kills (Low)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/transplants.ts#useTransplantBatch` (440-475) checks readiness, expiry, field occupancy and crop profile, but not `healthPct`; `#weatherFactorForNightMin` (342-346) returns only 0.9/0.95/1.
- **Why:** a batch whose health has decayed to zero still consumes a paid planting order, and no night is cold enough to kill a tray - the "weather survival" promise is only a small discount.
- **Fix:** refuse `healthPct <= 0` with `TRANSPLANT_UNHEALTHY` (enabling `raise_transplants`), and let a hard night minimum below the crop's cold tolerance zero the batch (or at least reach a documented kill band).
- **Positive regression:** a zero-health batch is refused before booking; a -10 C night kills a tender tray.
- **Negative regression:** a healthy batch on a mild night plants at factor 1 and a 3 C night still plants at 0.95.

## F102-03 - Plug-nursery profitability unproven (High, economic)

- **Evidence class:** committed-artifact (absence).
- **Where:** no nursery-only attempt; mixed reference unprofitable on seeds 1-3.
- **Fix:** add a nursery lifecycle driver with paired evidence and a provisional band.
- **Positive regression:** 365-day attempt completes with invariants holding.
- **Negative regression:** no-op golden hash unchanged.
