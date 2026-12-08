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

## Enhancement pass

Re-verified against current source (no runtime, no tests):

- P31-01: `resolveAerationHumidity` still has no production caller - `src` has only the definition (`harvest-moisture.ts:323`), tests use it (`tests/unit/engine/harvest-moisture.test.ts:7,195-220`). The live path is `storageAirForDay` (`storage.ts:1232`), which deliberately ignores caller overrides (`storage-logistics.ts:271-310`) and echoes them as `ignoredArgs` (`storage.ts:1258-1270`). Confirmed; the fix "call the helper" would regress that design.
- P31-02: glob of `lat.md/` for `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `navigation.md` -> no files. Confirmed.
- V31-04: still not re-derived. `fallbackArgKeysFor` reads the per-tool row from the minified JSON (`input-schema-fallbacks.ts:973-992`); the row cannot be inspected with line-based reads. Kept historical.

Not re-verified: whether `targetMoisturePct`/`availableHours` are admitted by the provider schema; any runtime or 365-day economic outcome.

Queries/reads used: `grep resolveAerationHumidity` in `src` and `tests`; `grep targetMoisturePct|availableHours` in `registry/storage.ts`; `grep fallbackArgKeysFor`; `grep storageAirForDay`; reads of `harvest-moisture.ts:300-369`, `storage.ts:1215-1274,945-1224,1800-1909`, `storage-logistics.ts:240-349,740-959`, `drying.ts:380-509,640-759,780-979,1700-1829`, `input-schema-fallbacks.ts:1-60,940-1019`; glob of `lat.md/` for the four missing docs.

Evidence-class summary: source-verified - P31-01, P31-02; historical - V31-04; runtime-probed - none.
