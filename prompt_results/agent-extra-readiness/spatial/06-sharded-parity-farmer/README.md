# README — sharded night-close parity farmer

Scope: one narrow systems lens — **does the reference/sharded night-close parity harness actually compare two implementations and publish a trustworthy result?** Re-run against current `src/` and `lat.md/` on 2026-11-28 (Bun 1.4.5). Verdict: **PARTIAL — publication was recently fixed; multi-worker parity is still untested and the published digest is too coarse to catch ULP divergence.**

The parity verdict is now real and published (`NightCloseParity`) and it gates `publishable`, but the published comparison is only `workers=0` versus `shardCount=1`. A caller-selected `shardCount` now exists, and `Object.is` detects a 1-ULP divergence at 4 shards that the published `hashF32` digest cannot see.

## Evidence legend

- `[SOURCE]` — source-verified: direct read of current `src/` or non-test `lat.md/` file.
- `[RUNTIME]` — runtime-probed: fixed-seed `--seed 1` probe executed this re-run (`/tmp/opencode/probe-b21/probeA.ts`, `probeShard.ts`, `probeShard2.ts`).
- `[ARTIFACT]` — committed artifact: checked-in file (`scripts/unused-exports-baseline.json`, named test, or doc).

## Stage documents

1. [Orientation](01-orientation.md) — seed-1 run, close paths used, no public worker knob.
2. [Reference close](02-reference-close.md) — `nightCloseSync` / `referenceNightClose` and its fingerprint.
3. [Sharded close](03-sharded-close.md) — `nightCloseShardedInline`, shard counts 1/2/4/8.
4. [Single shard](04-single-shard.md) — hard-coded-one-shard seam: resolved, but the harness still only tests 1.
5. [Caller trace](05-caller-trace.md) — bench/validity callers, `runPerformanceProfile` → validity gates.
6. [Cell fingerprint](06-cell-fingerprint.md) — `hashF32` digests and why they cannot catch a 1-ULP split.
7. [Run-state effect](07-run-state-effect.md) — neither close mutates run state; parity now changes a publication decision.
8. [Evidence and settlement](08-evidence-and-settlement.md) — where the verdict is published and what it proves.

## Findings index

See [findings-and-fixes.md](findings-and-fixes.md): 4 Medium, 4 Low; no Critical/High remain in the published-verdict path.

## Now-fixed since the stale audit

- `grid_night_close` now carries a `parity` object and `comparePerformanceProfile` fails on `parity.pass !== true` (commit `d65e9624`, `performance.ts:194-206,222,387-407,547-551`). `[SOURCE][RUNTIME]`
- `runPerformanceProfile` now has live callers in `scripts/validity-gates.ts:278-279,576-577`; `publishable` depends on `performanceParity.pass` (`:584`). `[SOURCE]`
- `nightCloseShardedInline` accepts `input.shardCount` and reports it (`pool.ts:30,64-67,96`), replacing the hard-coded `1`. `[SOURCE][RUNTIME]`
- `hashF32` now has a production caller (`performance.ts:9,391-392`). `[SOURCE]`

## Probe commands (reproducible)

```
/workspace/.bun/bin/bun /tmp/opencode/probe-b21/probeA.ts
/workspace/.bun/bin/bun /tmp/opencode/probe-b21/probeShard.ts
/workspace/.bun/bin/bun /tmp/opencode/probe-b21/probeShard2.ts
```

No source, test, config, doc, prompt, golden artifact, or folder outside this output folder was modified.
