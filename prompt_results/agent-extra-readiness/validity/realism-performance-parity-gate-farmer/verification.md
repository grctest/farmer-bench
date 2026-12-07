# Verification

## What verified

- `zoneCropValues` returns `null` for a field with no live zone stands
  (`src/farmbench/engine/realism/zone-nav.ts:21-36`), matching the documented
  standard-NAV invariance (`lat.md/engine-support.md#Zones and spatial readers`).
- `nightCloseSync` calls `referenceNightClose`; `nightCloseShardedInline`
  recombines per-shard partials (`pool.ts:47-104`).
- The reference accumulates sequentially (`kernels.ts:60-76`); the merge sums
  sorted partials (`shards.ts:125-131`).
- Parity is asserted with `Object.is` at shard counts 1,2,4,8
  (`performance.ts:435-456`).
- The profile records platform, node version, CPU model, load average, and
  per-sample percentiles (`performance.ts:578-588,303-321`).
- `comparePerformanceProfile` flags p95 breaches and parity mismatches and is
  folded into the release `publishable` (`scripts/validity-gates.ts:661,667-668`).

## What did not verify (not re-probed)

- Actual hash/NAV equality between `standard` and `realism_v1` at seed 42.
- Actual bit-identity of sync vs sharded at each shard count (arithmetic
  argument only).
- Measured p95 values against budgets.

## rg queries used

- `export function zoneCropValues|return null` under
  `src/farmbench/engine/realism`.
- `export function nightClose|nightCloseShardedInline|nightCloseSync|workers|fallback`
  under `src/farmbench/engine/spatial/parallel`.

## Evidence summary

| Claim | Evidence |
| --- | --- |
| Standard NAV unchanged with realism | source-verified fallback (`zone-nav.ts:36`) |
| Sharded == sync bit-identical | not guaranteed (`kernels.ts` vs `shards.ts`) |
| Realism labelled in budget | absent |
| Profile metadata + hash parity | present |

## Fixed setup

seed 42, current ruleset, "standard diversified farm", 365 days. Runtime not
re-probed.
