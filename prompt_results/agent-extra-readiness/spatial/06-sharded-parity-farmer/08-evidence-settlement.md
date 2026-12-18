# Stage 8 — Evidence and settlement

## What works (source-verified, with the full gate chain)

The prompt's central suspicion — "is parity asserted without evidence or is only a timing number
published?" — is **not** confirmed in this checkout.

- `performance.ts#NightCloseParity` (lines 201–213) publishes `shardCount`, `syncValue`,
  `shardedValue`, `bitIdentical`, `syncDigest`, `shardedDigest`, `workerCounts`, `pass`.
- `runPerformanceProfile` (`:548-589`) computes sync once and sharded at 1/2/4/8 shards, records all
  of the above per count in `parities`, aggregates an overall `parity`, and attaches both to the
  `grid_night_close` `PerformanceSample` (`:589`).
- `REQUIRED_PROFILE_LABELS` (`:722-730`) requires `grid_night_close` to appear exactly once with a
  baseline; `requiredProfileFailures` (`:738-757`, added since the prior audit) makes an empty or
  truncated profile fail instead of passing vacuously.
- `comparePerformanceProfile` / `comparePerformanceProfileStrict` (`:760-814`) fail on any
  `parity.pass !== true`, with a failure message that includes both values and both digests.
- The verdict is a real **release gate**:
  `scripts/validity-gates.ts:372-373,397-405` (`--self-check`: `harnessPass` includes
  `performanceParity.pass`) and `:679-687` (`--collect`: `publishable` requires
  `performanceParity.pass`); `scripts/release.ts:310,462` requires the collection's `publishable`
  before writing `dist/release.json`. So a crossed parity result blocks release.
- `validity.md#Performance profile evidence` accurately documents this chain; it also correctly
  notes the grid night-close parity is **not** part of `runNightlyHarness`
  (`validity.md#Nightly harness`: "The grid night-close parity figure is a bench-only comparison
  and is not one of these gates"). An agent reading the nightly section should look at the
  performance profile, not the nightly harness, for parity.

## What is broken or missing for an agent

- The verdict rides a timing sample rather than standing as its own published artifact (L3):
  `performance.ts:589 rows.push({ ...gridSample, parity, parities })` puts it on a
  `PerformanceSample`. It is reachable and gate-wired, but an agent must dig into a perf profile to
  find it; there is no `PublicationGateResult` or season-report field carrying the parity result.
- The two criteria diverge (M2): harness `bitIdentical` vs runner notice 6 dp `checksumIdentical`.
- The dead helper named for parity (M1) and the default-1 shard (L1) remain as described in stages
  4–6.
- `performanceProfileGate` (`performance.ts:872-881`) has no live caller outside its own file
  (grep: only definition + e2e spec mention); the CLI uses `comparePerformanceProfile(Strict)`
  directly. Published but unwired (L4).

## How to fix

- Publish `parity`/`parities` as a top-level field on `PerformanceProfile` (or a dedicated
  `nightCloseParity` section of the validity evidence) in addition to the sample, and surface it
  in `validity-gates.ts --collect` output beside `performanceParity`.
- Unify the comparison criterion across harness, notice and helper (M1/M2).
- Wire or remove the dead `performanceProfileGate` and `verifyNightCloseParity` helpers (L4/M1).

## Evidence

source-verified (`performance.ts:201-217,489-589,722-814,872-881`;
`scripts/validity-gates.ts:284-285,372-373,397-405,679-687`;
`scripts/release.ts:310,462`). Runtime not re-probed.
