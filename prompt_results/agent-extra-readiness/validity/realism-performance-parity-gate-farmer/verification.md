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

## Enhancement pass

Re-verified every finding against current source; no runtime was run (no bash,
no dispatcher probe, no model provider, no lat CLI).

- F17-1: `kernels.ts:60-76` accumulates sequentially, `shards.ts:125-131`
  merges sorted partials, `performance.ts:441` compares with `Object.is`.
  Arithmetic counterexample added (`[1e16, 1, 1]`); the failure is fail-closed.
- F17-2: no realism label in `PERFORMANCE_BUDGETS`/`PERFORMANCE_BASELINE`
  (`performance.ts:34-49,592-605`); `REQUIRED_PROFILE_LABELS` (`:607-615`) has
  no reader; `--profile` coverage uses baseline keys
  (`scripts/validity-gates.ts:280-303`). Fix corrected accordingly.
- F17-3: `NightCloseParity` (`performance.ts:195-207`) has no timing fields;
  the profile times only the sharded close at shard count 1 (`:466-473`).
- NEW-01: dead `REQUIRED_PROFILE_LABELS` (grep: declaration only).
- NEW-02: `verifyNightCloseParity` (`pool.ts:134-145`) has no caller.
- NEW-03: `--profile` `pass` omits `comparison.pass`
  (`scripts/validity-gates.ts:311`).

Could not re-verify: actual standard-vs-realism hash/NAV equality, actual
bit-identity at each shard count, and measured p95 values (runtime not
re-probed; the counterexample is arithmetic only).

Read/grep queries used:

- Reads: `src/farmbench/engine/spatial/parallel/pool.ts`, `shards.ts`,
  `kernels.ts:1-98`, `src/farmbench/validity/performance.ts`,
  `src/farmbench/engine/realism/zone-nav.ts`,
  `src/farmbench/engine/scoring.ts:1180-1219`,
  `src/farmbench/engine/spatial/grid-tick.ts:985-1144`,
  `lat.md/validity.md`, `lat.md/engine-support.md:67-81`,
  `lat.md/runner-internals.md:63-77`, `scripts/validity-gates.ts`.
- Greps: `REQUIRED_PROFILE_LABELS`; `zoneCropValues`;
  `verifyNightCloseParity|nightCloseSync|nightCloseShardedInline` over `*.ts`.

Evidence classes: every enhancement claim is source-verified (F17-1 arithmetic
only); no new committed-artifact, runtime-probed or historical claims. Counts:
confirmed 3, corrected 0, invalidated 0, new 3.
