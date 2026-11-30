# Stage 2 — Catalog and probability

## What the agent needs

The dome must be catalogued with magnitude bands, and the seeded regime must draw it at the stated annual probability.

## What works

- `CALIBRATED_EXTREMES` heat_dome entry (`calibrated-weather.ts:312-321`) with `cornPollinationLossPerDay: [0.05,0.1]`; `extremeAnnualProbability('heat_dome') = 1/6` (midpoint of return interval). [source-verified]
- `extremeEnabled` (`calibrated-weather.ts:375-380`) gates by the enabled pack; `DEFAULT_ENABLED_EXTREME_PACK` enables all extremes. [source-verified]
- `EVENT_MAGNITUDES` (`events-breadth.ts:15`) defines the dome magnitude band. [source-verified]
- Docs: `lat.md/events-markets.md#Markets and risks#Event magnitude and breadth`, `lat.md/validity.md#Validity#Calibration and performance`. [source-verified]

## What is broken or missing

- No new break at the catalog layer. The published probability is real, but the seeded draw path is gated by an unreachable weather trigger (D-01). [source-verified][runtime-probed]

## How to fix

Keep the catalog; make the trigger reachable or expose an arming scenario that respects the stated probability semantics.

## Renewal (current source)

Stage is functionally complete: `CALIBRATED_EXTREMES` (`calibrated-weather.ts:283-321`) and `EVENT_MAGNITUDES` (`events-breadth.ts`) carry the dome bands and 1/6 annual probability, and public arming exists. The seeded draw is still blocked by the unreachable weather trigger (F1).
