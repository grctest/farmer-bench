# Stage 7 — Probe

The intended probe sells one in-date and one expired finished lot under `--seed 1` and compares cash and inventory. It could not be run reproducibly in this environment; no result has been fabricated.

## What works

- A deterministic CLI entry point exists: `README.md:43-45` documents `bun run farmbench run --seed 1` and the scripted driver; the dispatcher and phase clock are the canonical execution path (`src/farmbench/runner/dispatcher.ts#invokeTool`, [[lat.md/tools#Dispatcher sessions]]).
- The relevant tools are registered and callable from a seeded session if the filesystem permits (stage 4).

## What is broken or missing for an AI agent

- Three `--seed 1` attempts failed before any run began with `error: EIO reading "/workspace/farmer-bench/src/farmbench/cli/commands/verify-run.ts"` (Bun v1.3.14, exit 1). The shared mount and Bun file reads are unreliable for this binary; `/workspace/.tools/bun` was not present for a fallback attempt.
- No in-date/expired cash comparison or ignored-argument observation was obtained in this audit; all stage claims therefore rest on source-verified caller chains and the committed baseline rather than runtime output.

## How to fix

- Run the probe on a stable checkout/mount and record raw output verbatim: `createRun({seed:'1'}) → createSession → invokeTool` for `build_processing_line`, `manage_livestock collect unit:'kg'`, `process_value_added_batch`, then `sell_product` in date and after `advanceProcessingNight` has marked the lot spoiled.
- Commit that script as a regression under `tests/unit/` so future audits do not depend on an ad-hoc shell command, and pin the reference namespace in `docs/reference/`.

## Evidence

- Probe transcript (this audit): three attempts, each `error: EIO reading "/workspace/farmer-bench/src/farmbench/cli/commands/verify-run.ts"`; no run started. [[lat.md/validity-evidence#Automated evidence assembly]]
- Source paths used instead: `src/farmbench/tools/registry/value-added-processing.ts:20,42,67`; `src/farmbench/tools/registry/markets.ts:77-178,527-574`; `src/farmbench/engine/value-added-processing.ts:588-628`.
- Probe availability: unavailable; see also finding F-09 in [findings-and-fixes.md](findings-and-fixes.md).
