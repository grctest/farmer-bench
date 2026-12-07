# Stage 2 - Grade truth from lot

Fixed evidence: seed 42, current ruleset, 365 days. Ledger delta: **not re-probed**.
Status: **works**.

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
| --- | --- | --- | --- |
| Harvest grade from condition | stress bands to `florist_a/b/c/cull` | `src/farmbench/engine/flower-quality.ts:55` | source-verified |
| Grade persisted in a snapshot | `FlowerQualityState.grade` | `src/farmbench/engine/flower-quality.ts:16` | source-verified |
| Night decay downgrades monotonically | `advanceFlowerQuality` | `src/farmbench/engine/flower-quality.ts:153` | source-verified |
| Sale grade resolves from lot | `persistedFlowerSaleGrade` prefers stamped grade then snapshot, floors to cull | `src/farmbench/engine/flower-quality.ts:240` | source-verified |
| Direct sale reads the lot grade | `directSaleEffectiveGrade` returns `lot.grade` | `src/farmbench/tools/registry/market-channels.ts:126` | source-verified |
| Florist demand settles from lot grade | `effectiveSaleGrade` passed to `settledLotPriceCents` | `src/farmbench/engine/flower-enterprise.ts:355` | source-verified |

## Trace

At harvest `evaluateFlowerQuality` computes a grade from cumulative quality minus disease, hail, frost, water stress, delay and heat. Each Night `advanceStoredCropQuality` decays vase life and can only move the grade down the ladder. At sale the grade is read from the lot, never from an argument.

## What works

The grade is state-derived and monotonic, and the cull floor prevents a missing grade from becoming premium.

## What is broken

Nothing.

## Fix

None.
