# 11 — Failure modes and recovery

## Scope

Distinct failures: fuel out, overheat > 60 °C, out-of-band calibration, full
destination bin, broken burner, double claim. Each must fail non-destructively
with a specific code and a recovery path; invariants must hold.

## Failure matrix

| Failure | Code | Non-destructive | Recovery path | Live? |
|---|---|---|---|---|
| Fuel out | `NO_DRYER_FUEL` | yes (lot unchanged, no fee) | `manage_storage action=refuel_dryer` + `suggestedAmountCents` | yes, when a persisted tank exists |
| Overheat > 60 °C | none | — | impossible: `setDryingAirTempC` clamps to ceiling | **no** (GD-04) |
| Out-of-band calibration | none | — | no calibration action | **no** (GD-06) |
| Full destination bin | `UNSAFE_STORAGE` | yes | `redirect: ['store_grain']`, `build_structure` | yes |
| Broken burner | `DRYER_BROKEN` | yes | names `repair_infrastructure_asset` (wrong surface) | **gate only** (GD-03) |
| Double claim | `replayed: true` | yes | once-key `dryerBatchOnceKey` / `dryerBatchFeeOnceKey` | yes |
| Insufficient cash | `INSUFFICIENT_FUNDS` | yes | `borrow_operating_line` | yes |
| Non-grain lot | `NON_GRAIN_LOT` | yes | `store_grain` | yes |
| Already dry | `ALREADY_DRY` | yes | — | yes |

## Trace

| Gate | Tool / action | Registration | Handler | Engine mutation | Invariants | Observation | Settled | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Fuel gate | `dry_batch` | `storageToolEntries` 25 | `dryBatch` | pre-check before `recordDryingBatch` | `assertDryingBatchState` | `requiredGallons`, `availableGallons` | no double post | `src/farmbench/tools/registry/storage.ts#dryBatch` | `source-verified` |
| Double claim | `dry_batch` replay | same | `dryBatch` | `hasLedgerOnceKey(dryerBatchOnceKey)` short-circuit | `assertDryingBatchState` | `replayed: true` | once-keys | `src/farmbench/engine/drying.ts#dryerBatchOnceKey` | `source-verified` |
| Capacity overflow | `dry_batch` | same | `dryBatch` | accepted slice only; overflow untouched | drying batch record | `CAPACITY_EXCEEDED` | accepted slice only | `src/farmbench/tools/registry/storage.ts#dryBatch` | `source-verified` |
| Invariants | dispatcher post-invoke | `runner/dispatcher.ts` | `assertStateInvariants` | `assertDryerAssetState`, `assertDryingBatchState` | both listed in `invariants.ts` | — | — | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | `source-verified` |

## Evidence matrix

| Gate | Result |
|---|---|
| Non-destructive rejection | yes for implemented codes |
| Specific code | yes for implemented codes |
| Recovery path works | yes for fuel/full-bin/cash/double-claim; no for broken dryer; absent for overheat/calibration |
| Invariants conserve bushels/moisture | yes (dry-matter formula + integer rounding) |

## Status

- Outcome: **Partially functional**. Findings GD-03, GD-04, GD-06, GD-12.
