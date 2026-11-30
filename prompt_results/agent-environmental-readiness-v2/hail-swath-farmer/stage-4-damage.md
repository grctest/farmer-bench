# Stage 4 — Damage

## What the agent needs

Swath intensity must convert into real stand damage with harder-hit fields losing more.

## What works

- `hailDamageFactor({intensity, stage})` (`yield.ts:416-435`) is applied at `agronomy.ts:1214-1222`; damage enters physical quality and can kill young stands above `HAIL_KILL_THRESHOLD = 0.6` (`agronomy.ts:170`). [source-verified]
- `FieldObservation.hailDamagePct` and stand telemetry publish the damage. [source-verified]
- Docs: `lat.md/crops.md#Crops and soil#Yield and harvest`, `lat.md/weather.md#Weather and climate#Field weather`. [source-verified]

## What is broken or missing

- **H-07 (Medium):** the kill is a binary cliff at 0.6 (`agronomy.ts:170`) with graded survival above/below only via the quality factor; harvest reports omit a hail breakdown (`crop-completion.ts`), limiting attribution. [source-verified]

## How to fix

Publish the threshold and graded survival; add hail factor and `deathCause` to the harvest report.

## Renewal (current source)

Stage is functionally live: `hailDamageFactor` (`yield.ts:416-435`) is applied at `agronomy.ts:1214-1222` and stage telemetry publishes `hailDamagePct`. Residual gaps are the binary kill cliff at 0.6 and no hail breakdown in the harvest report (F5).
