# 05 — Caller trace (who reaches the two close paths?)

## Contract from the docs

`lat.md/spatial-internals.md#Shards and reference close` states `verifyNightCloseParity` "has no live caller in `engine/` or `scripts/`", and `lat.md/validity.md#Performance profile evidence` states the helpers "are called only by the performance profile and `scripts/bench/*`; the live Night close is `applyGridTickToState` driving `closeDayCell`". The docs also name `shardParityNoticeForEntry` as the opt-in runner-tick route.

## Caller map (source-verified, `rg`)

`nightCloseSync` (`pool.ts:39`) and `nightCloseShardedInline` (`pool.ts:58`):

| Caller | File:line | Reached from |
|---|---|---|
| `shardParityNoticeForEntry` | `src/farmbench/engine/spatial/grid-tick.ts:1524` (calls at 1537/1538) | `applyGridTickToState` (`grid-tick.ts:1577`) line 1639, only when `shardParityCheckEnabled` |
| ↳ flag derivation | `shardParityCheckEnabledFor(state.runConfig) \|\| options.shardParityCheckEnabled` (`grid-tick.ts:1593`) | `run-config.ts:354` |
| ↳ flag origin | `createRun({shardParityCheckEnabled})` (`facade.ts:181`) | `farmbench run --shard-parity` (`cli/args.ts:150` → `cli/commands/run.ts:201`) |
| `runPerformanceProfile` | `src/farmbench/validity/performance.ts:485` (calls 518/522/556) | `scripts/validity-gates.ts:283` (`--profile`), `:383` (`--self-check`), `:691` (`--collect`) |
| `scripts/bench/parallel-bench.ts` | lines 177, 234, 294 | operator: `bun scripts/bench/parallel-bench.ts` (no package script) |
| `scripts/bench/parallel-workers.ts` | lines 41–42, 222–223 | `parallel-bench.ts` (`nightCloseParallel`) |
| `scripts/bench/year-proof.ts` | lines 131, 160 (`nightCloseSync` only) | operator: `bun scripts/bench/year-proof.ts` (no package script) |
| unit tests | `tests/unit/parallel-determinism.test.ts`, `tests/unit/parallel-pool-persistent.test.ts`, `tests/unit/engine/grid-audit-fixes.test.ts` | `bun test` |

`verifyNightCloseParity` (`pool.ts:164`): **zero callers** outside its own declaration — confirmed by `rg -n verifyNightCloseParity src scripts tests`.

`referenceNightClose` (`kernels.ts:62`): `nightCloseSync` (`pool.ts:44`), tests, and `parallel-bench` indirectly. `hashF32` (`kernels.ts:84`): `performance.ts:13` (sync/sharded digests), `parallel-bench.ts`, tests.

`shardChunks` (`src/farmbench/engine/spatial/grid.ts:346`) calls `planGridShards` and has **no caller outside tests** (`tests/unit/engine/grid-tick-wiring.test.ts:492`) — another dead exported helper.

## Is either path reached from the runner tick?

Yes — but **only** through the opt-in notice, and only when the operator passes `--shard-parity`:

- default seed-1 run: `GRID_SHARD_PARITY notices=0` (probe 02);
- `shardParityCheckEnabled: true` seed-1 run, first `endPhase`: one `GRID_SHARD_PARITY` notice on `F-001`, `day=1`, `phase=morning`, `shardCount=4`, `bitIdentical=true`, `checksumIdentical=true` (probe 02).

No tool surface reaches the parity helpers; the dispatcher exposes no run-config mutation for `shardParityCheckEnabled` (grep of `src/farmbench/tools` and `src/farmbench/runner` returns zero hits).

## What works / what is broken

- **Works:** the opt-in notice is a real, reachable season-time caller (probe-verified); the tie to the CLI flag is clean; `applyGridTickToState` leaves the default path untouched (no notice, no cost) when the flag is off, which matches the docs' "absent flags keep the default tick byte-identical".
- **Broken:** `verifyNightCloseParity` and `shardChunks` are exported helpers with no live caller. `runPerformanceProfile` is only reachable from the operator script `scripts/validity-gates.ts`; an agent playing a season cannot invoke it or read its verdict.
- **Broken:** the notice is the only season-time caller, yet it is not a "night close" comparison — it computes the 18-layer stride-mismatched reduction described in 01/03.

## Fix

- Wire `verifyNightCloseParity` into `runPerformanceProfile`'s per-count loop (replace the hand-rolled comparison) so the advertised helper is the one that runs.
- Delete `shardChunks` or use it in a live path; keep the export list honest.
- Add an agent-facing read tool for parity (see 01) — or, if parity is intentionally operator-only, state that in `lat.md/validity.md` so no caller assumes the agent can observe it.
