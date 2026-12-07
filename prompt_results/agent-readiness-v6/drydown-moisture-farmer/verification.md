# Verification

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime: **not re-probed**.

## What verified

- `manage_storage` dispatches `estimate`/`dry`/`dry_batch`/`aerate` (`storage.ts:1822-1862`); `store_grain` registered (`:1869`).
- Drying authorities have live callers: `estimateDrying` (`storage.ts:1683`), `planDryerBatch` (`:898`), `dryGrainLot` (`:950`, `:1076`).
- Aeration resolves weather air (`storage.ts:1232`) and posts fan cost (`drying.ts:1765-1777`).
- `resolveAerationHumidity` has no production caller (only tests).
- Night risk/shrink symbols exist and are wired (`advanceWetHoldingClocks`, `grainNightShrinkLoss`, `mycotoxinRiskIndex`, `siloHeatingRisk`).

## What did NOT verify

- Whether a seed-42 365-day run is profitable.
- Whether partial-capacity retries cannot double-charge at runtime.
- `manage_storage` provider schema for `targetMoisturePct`/`availableHours` (minified JSON not inspectable without shell tooling).
- Exact one-time shrink behaviour across the year boundary.

## Queries used

```
grep "estimateDrying|dryGrainLot|planDryerBatch|dryerBatchFuelGallons|safeStorageMoisture|aerateGrainLot|aerationEquilibriumMoisturePct|mycotoxinRiskIndex|grainNightShrinkLoss|siloHeatingRisk|storageCapacityAvailable" src/farmbench
grep "resolveAerationHumidity" /workspace/farmer-bench
grep "targetMoisturePct|dryHours|dryingHours|availableHours" src/farmbench/tools/registry/storage.ts
grep "manage_storage" src/farmbench/tools/input-schema-fallbacks.ts
```

## Evidence summary

| Class | Count |
|---|---|
| source-verified | stages 1-6; P31-01/P31-02 |
| committed-artifact | none |
| runtime-probed | 0 |
| historical | V31-01 (reproduced as Low), V31-04 (not re-derived) |
