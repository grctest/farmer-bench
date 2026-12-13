# Stage 3 - Dry-run survival

Does `invokeDryRun` still produce a preview without mutating during Night?

## What works

- `invokeDryRun` is genuinely side-effect free: it `structuredClone`s both state and args, runs the real handler on the clone, and returns the **original** state with a `DryRunPreview` (`previewDigest`, sorted `previewChanges`, `stateChanged`) in `data` (`src/farmbench/tools/dry-run.ts:30-62`). `withDryRun` only diverts when `dry_run === true` (`:64-76`), and `withDryRunEntries` wraps the eleven dry-run domains (`src/farmbench/tools/registry.ts:218-236,790-800`).
- Admission is explicit: `toolAcceptsDryRun` checks the tool's domain (`src/farmbench/tools/registry.ts:233-236`), and the dispatcher rejects `dry_run` on any other tool with `VALIDATION_ERROR` at `/dry_run` (`src/farmbench/runner/dispatcher.ts:1130-1147`; `src/farmbench/runner/tool-validation.ts:292-303`).
- `lat.md/tool-domains.md#Dry run` describes exactly this contract, including that `observe` is deliberately excluded.

## What is broken or missing

- **`FB-02-01` (Medium): a dry run of a mutating tool is refused at Night.** The Night gate tests `isReadOnlyTool(tool)`, and `withDryRun` never changes `readOnly` (`src/farmbench/tools/dry-run.ts:64-76`), so `buy_machine({dry_run: true})` at Night hits `PHASE_NOT_ALLOWED` before the wrapper runs (`src/farmbench/runner/dispatcher.ts:1164-1184`). `lat.md/simulation.md#Phase clock` explicitly says "`dry_run` previews (which run on cloned state) ... remain callable" in a resumed or forced Night session. The only dry-run special case in the dispatcher is `advance_one_day` (`src/farmbench/runner/dispatcher.ts:1305-1317`), and that tool is declared `M/A/E`, so it is itself unavailable at Night (`src/farmbench/tools/registry/labor.ts:879-892`).
- The current behavior is pinned by a test: `tests/unit/agent-readiness-wave-h.test.ts:222-247` forces `phase: 'night'` and expects `buy_machine` with `dry_run: true` to return `PHASE_NOT_ALLOWED`. So the code is intentional; the documentation (and this audit lens) is what disagrees.

## How to fix

- Preferred: exempt `dry_run` previews from the Night gate, since the wrapper cannot write live state - e.g. in `invokeToolCore`, `const previewOnly = asRecord(args)['dry_run'] === true && tool.acceptsDryRun === true;` and include `previewOnly` in the gate's allow condition. Keep the existing reflection filter if previews should stay out of reflection.
- Alternatively, correct `lat.md/simulation.md#Phase clock` and this lens' assumption, and state in the Night window metadata that previews are blocked.
- Either way, align the test with the chosen contract.

## Evidence

- `src/farmbench/tools/dry-run.ts:30-76`; `src/farmbench/tools/registry.ts:218-236,790-800`; `src/farmbench/runner/dispatcher.ts:1130-1147,1164-1184,1305-1317`; `src/farmbench/tools/registry/labor.ts:879-892`.
- `tests/unit/agent-readiness-wave-h.test.ts:222-247`; `tests/unit/runner/dry-run-safety.test.ts:22-52`.
- `lat.md/tool-domains.md#Dry run`; `lat.md/simulation.md#Phase clock`.
- Runtime: not re-probed.
