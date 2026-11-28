# Bin mixing and silo heating

Checks that mixing wet into dry debits the lot once with integer-safe quantity, and silo heating risks real bushel losses.

## Documented intent
- `lat.md/crop-operations.md#Hauling and storage`: bin capacity and spoilage consequences.

## Current source
- `binMixingSpoilageShare` (`engine/storage-logistics.ts:776`) returns `min(0.25, (spread - limit) * 0.04)` — saturates at 25%. `[source-verified]`.
- `binMixingSpoilageLoss` and `siloHeatingRisk` debit integer-safe quantities; Night wiring at `market-system.ts:411–437`. `[source-verified]`.

## Finding
- **SR-2 (still open, Low):** share saturates at 25% for large moisture spreads (spreads of 10pp and 20pp both yield 0.25). `[source-verified]`. Document as a published physical limit or recalibrate with evidence.

## Verdict
Night debit: **pass**. Curve calibration: **documentation gap**.
