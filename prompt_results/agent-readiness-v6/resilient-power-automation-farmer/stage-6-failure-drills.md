# Stage 6 — Failure drills

`inspect_infrastructure_asset`, `repair_infrastructure_asset`, `get_bin_safety_status`, and
irrigation/housing tools: failed wells/pumps block irrigation, failed barns reduce usable
housing, failed bins/silos increase Night shrink, repairs restore the exact blocked seam.

## Tools / symbols

- `src/farmbench/engine/infrastructure-assets.ts#failedInfrastructureKinds`,
  `#failedStorageSpoilageFactor`
- `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries`
- `src/farmbench/engine/power-system.ts#generatorInfrastructureFactor` (120-131)
- `src/farmbench/engine/drying.ts#grainNightShrinkLoss`

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | inspect/repair/bin-safety tools registered | source-verified |
| Reachable | requires an installed infrastructure asset | source-verified |
| Executed | inspect returns condition; repair restores | source-verified |
| Effective | `failedInfrastructureKinds` gates irrigation/housing/storage | source-verified |
| Observable | bin safety status + alerts | source-verified |
| Settled/durable | condition persisted | source-verified |
| Repeatable | repair cost priced, seam restored | source-verified |

## Trace

- **Failed generator:** `generatorInfrastructureFactor` returns 0 when any generator asset
  is `failed` or `conditionPct <= 20` (`power-system.ts:108-131`), derating both
  `generatorUsable` and `powerAvailable`.
- **Storage shrink:** `failedStorageSpoilageFactor` feeds `grainNightShrinkLoss`.
- **Housing:** failed barns reduce usable housing via `invokeMoveHerd` gates.
- **Recovery:** repair restores condition so the exact seam reopens.

## Assessment

**Functional (source).** Failed assets propagate into power, storage and housing seams and
repairs restore them.
