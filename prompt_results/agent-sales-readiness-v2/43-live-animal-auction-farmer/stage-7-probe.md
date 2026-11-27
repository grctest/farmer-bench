# Stage 7 — Probe

The intended probe runs a reserve-met and a reserve-failed auction under `--seed 1` and compares cash and herd. It could not be run reproducibly here; no result has been fabricated.

## What works

- A deterministic CLI entry point exists (`README.md:43-45`) and the dispatcher/phase clock provide a seeded session path (`src/farmbench/runner/dispatcher.ts#createSession`, [[lat.md/tools#Dispatcher sessions]]).
- The auction tool is reachable from such a session if the filesystem permits (stage 2).

## What is broken or missing for an AI agent

- Three `./node_modules/.bin/bun run farmbench run --seed 1` attempts failed before execution with `error: EIO reading "/workspace/farmer-bench/src/farmbench/cli/commands/verify-run.ts"`; `/workspace/.tools/bun` was not available as a fallback.
- No reserve-met cash decomposition or reserve-failed herd/loss observation was obtained in this audit. Given stages 3 and 6, a reserve-failed probe would in any case return `AUCTION_UNSOLD` with unchanged state.

## How to fix

- Pin a reproducible `createRun({seed:'1'}) → createSession → invokeTool('manage_livestock',{action:'auction',...})` probe as a committed regression, capturing base, each bid, commission, shrink, yardage, net cash, herd before/after, and `ignoredArgs`/`appliedArgs`.
- Re-run after the reserveFailure fix (stage 6) and assert a real ledger loss on the unsold arm.

## Evidence

- Probe transcript (this audit): three attempts, each `error: EIO reading "/workspace/farmer-bench/src/farmbench/cli/commands/verify-run.ts"`; no run started. [[lat.md/validity-evidence#Automated evidence assembly]]
- Source paths used instead: `src/farmbench/tools/livestock/registry-livestock-depth.ts:315-462`; `src/farmbench/engine/livestock-processing.ts:154-187,309,631-648`.
- Probe availability: unavailable; see also F-09 in [findings-and-fixes.md](findings-and-fixes.md).
