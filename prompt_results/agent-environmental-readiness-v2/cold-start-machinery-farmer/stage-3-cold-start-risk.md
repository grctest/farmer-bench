# Stage 3 — Cold-start risk

Question: does summer diesel in freezing weather create real failure risk, and is the magnitude published?

## Design intent

The prompt cites `COLD_START_UPSET_PCT` as the calibrated cold-start upset magnitude.

## What works (source-verified + runtime-probed)

- `machinery.ts#coldStartFailureRisk` (`:1307-1313`) returns 0 for winter diesel and 0.25 for summer diesel in freezing weather; `#sprayerWaterFreezeRisk` mirrors 0.25 (`:1322-1323`).
- **Runtime-probed:** `(false,true)=0.25`, `(true,true)=0`.

## What is broken / missing for an AI agent

- **F-02:** there is no `COLD_START_UPSET_PCT` constant — the 0.25 is an inline literal duplicated in two helpers, with only a comment claiming a "published" band. An agent/tool cannot discover or adjust the authority.
- **F-03:** the risk is computed only for machines with `fuelTankL > 0` (`machinery-system.ts:318-321`), so non-fuel implements get no cold-start uplift in the breakdown roll.

## How to fix

Export `COLD_START_UPSET_PCT` from `machinery-system.ts`, consume it in both helpers, and extend eligibility to `winterExposureEligible` machines with a distinct sprayer-water source.
