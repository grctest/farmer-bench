# Stage 5 — Caller trace

## What works (source-verified, with caller chains)

Both close paths are reachable only from benchmark/validity code and the opt-in notice. No
dispatcher route or registered tool invokes them.

1. **Validity harness (gate-wired):**
   `scripts/validity-gates.ts:284` (`runProfile`) → `performance.ts#runPerformanceProfile:548,552,585`.
   Same module at `:372-373` (`--self-check`) and `:679-680` (`--collect`) →
   `comparePerformanceProfile` → `harnessPass` (`:397-405`) / `publishable` (`:686-687`) →
   `scripts/release.ts#runReleaseWorkflow` requires `validityCollection['publishable'] === true`
   (`release.ts:310,462`). This is a genuine release gate.
2. **Bench surfaces (bench-only):**
   `scripts/bench/parallel-bench.ts:177,234,294` and
   `scripts/bench/parallel-workers.ts:41-42,222-223` and `scripts/bench/year-proof.ts:131,160`.
   These are not imported by `src/farmbench/**` runtime code; `lat.md/scripts-and-tooling#Bench and docs`
   describes them as harnesses.
3. **Runner notice (opt-in, advisory):**
   `cli/args.ts:150 --shard-parity` → `cli/commands/run.ts:86,189-190` → `facade.ts:178-179` →
   `run-config.ts:272-273` → `grid-tick.ts:1586-1588` → `shardParityNoticeForEntry` (`:1517-1560`,
   called at `:1631-1639`). Default runs do not emit it.
4. **Tests:** `tests/unit/parallel-determinism.test.ts`,
   `tests/unit/parallel-pool-persistent.test.ts`, `tests/unit/engine/grid-audit-fixes.test.ts`
   call both paths directly.
5. **No tool route:** grep of `workerCount|shardCount|shard_count` under `src/farmbench/tools/**`
   found no thread/shard argument; `invokeTool` never reaches `pool.ts`.

## What is broken or missing for an agent

- **Resolved since prior audit:** the runner notice now *has* a producer (`--shard-parity`). Prior
  finding F2 ("no CLI/tool/config writer sets `shardParityCheckEnabled`") is fixed.
- The notice is still **advisory-only**: it appends a `NoticeState` to `state.notices`
  (`grid-tick.ts:1633-1638`) and changes no settlement, NAV or tool availability. An agent cannot
  make a decision from it beyond reading a message; it cannot fail a run or a phase.
- The helper actually named for parity, `pool.ts#verifyNightCloseParity` (lines 164–175), has
  **no live caller** anywhere in `src/`, `scripts/` or `tests/` (grep found only its definition and
  an e2e spec mention). Finding M1.

## How to fix

- Either remove `verifyNightCloseParity` or wire it into the harness as the single comparison
  authority, after upgrading it to bit-identity (see M1).
- If the notice is meant to be more than diagnostic, give it a concrete effect (e.g. fail a
  `--shard-parity` run when `bitIdentical` is false) or rename it to `GRID_SHARD_PARITY_ADVISORY`
  so agents do not read it as a gate.

## Evidence

source-verified caller chains enumerated above. No runtime probe executed.
