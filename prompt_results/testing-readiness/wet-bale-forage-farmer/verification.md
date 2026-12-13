# Verification

## Fixed setup

- Seed 42 (prompt suggests `--seed 1`; only the Night `uniform` rolls depend on the seed), current ruleset, opening scenario "standard diversified farm", horizon 365 days.
- Runtime: **not re-probed**. No test suite, check chain, dispatcher probe, model provider or lat CLI was run. Evidence is source + committed artifacts only.

## What was verified

- `FORAGE_STORAGE` publishes barn 0.5%, field 4%, bag 1.5%, bunker 2.5% monthly loss with 0/0/2/1 cents-per-kg cost (`src/farmbench/engine/forage-constants.ts:7-12`).
- `advanceForageNight` is called from the labour/Night system (`src/farmbench/engine/labor-system.ts:549`) and applies storage loss, combustion and lot quality decay (`src/farmbench/engine/forage.ts:680-874`).
- Baling refuses moisture at or above the severe gate and stamps combustion risk above the safe band (`src/farmbench/engine/forage.ts:922-924`, `:1025-1038`).
- `consumeInventoryQuantity` reduces quantity and value together (`src/farmbench/engine/storage-logistics.ts:885-925`).
- `advanceStoredCropQuality` runs in agronomy and skips the physical loss for owned forage lots while writing grade/`storageLossPct` (`src/farmbench/engine/agronomy.ts:2150`; `src/farmbench/engine/crop-quality.ts:1333-1365`).
- `sell_forage` applies the spoilage share and effective grade (`src/farmbench/tools/registry/markets.ts:790-805`).

## What was not verified

- No dispatcher run, so baling and sale success paths are inferred from handler code, not executed.
- No seeded Night run to measure actual kg lost or combustion frequency.
- No invariant sweep executed; `assertForageState` was read, not run.

## Queries used (rg/grep equivalents)

- `FORAGE_STORAGE|FORAGE_STORAGE_CAPACITY_KG|advanceForageNight|baleForage|combustionRiskPct` under `src/farmbench`.
- `consumeInventoryQuantity|storageLossPct|nightlySpoilageOwned` under `src/farmbench`.
- `advanceStoredCropQuality` under `src/farmbench`.
- `sell_forage|haySiloHeatingRisk|forageLotSaleBlockReason` under `src/farmbench`.

## Evidence summary

| Claim | Class | Location |
| --- | --- | --- |
| Storage bands and costs | source-verified | `src/farmbench/engine/forage-constants.ts:7-12` |
| Night spoilage uses the band | source-verified | `src/farmbench/engine/forage.ts:702-729` |
| Combustion posts a bounded loss | source-verified | `src/farmbench/engine/forage.ts:734-795` |
| Spoilage has no ledger posting | source-verified | `src/farmbench/engine/forage.ts:715-729` |
| Per-day floor zeroes small lots | source-verified | `src/farmbench/engine/forage.ts:720-726` |
| Heating/sale-block branches unreachable | source-verified | `src/farmbench/engine/forage.ts:922-924`, `:309-323`, `:798-810` |
| Lot qualityPct has no NAV/price consumer | source-verified | `src/farmbench/engine/forage.ts:798-818` |

Evidence classes: source-verified for all findings; runtime-probed none; committed-artifact none new; historical none.
