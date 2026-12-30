# 5. Dry-run wrapper — `withDryRun` never mutates live state

**Question:** does `withDryRun` guarantee no live-state mutation during a preview?

**Verdict:** yes. Live state is untouched on every preview probed, and `invokeDryRun` returns the original state reference.

## Documented contract

- `lat.md/tool-domains.md#Dry run` (line 23) — `withDryRun` wraps a tool; `withDryRunEntries` wraps a group; `invokeDryRun` runs the preview without touching farm state; a dry run returns the *original* state with a `DryRunPreview`.

## Source trace (live callers)

- `withDryRun` (`src/farmbench/tools/dry-run.ts:60-70`): only intercepts when `args.dry_run === true`; otherwise calls the real handler.
- `withDryRunEntries` (`dry-run.ts:71-80`): wraps every entry in a group.
- Live caller: `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:887-888`) wraps every tool whose domain is in `DRY_RUN_DOMAINS` (352 tools on seed 1).
- `invokeDryRun` (`dry-run.ts:27-57`) clones `state`/`args` with `structuredClone`, invokes the handler on the clone, hashes both states with `canonicalHash`, and returns `{state, code, data: preview}` where `state` is the untouched original.
- Public re-export: `src/farmbench/public/ops-tools.ts:5-7`.

## Runtime evidence (`seed: "1"`)

From `probes/probe-dry-run.seed1.out`:

- `hire_worker` with `dry_run: true`: `liveStateUnchanged: true` (`stateHashBefore === stateHashAfterDry`), and the preview returned `{dryRun: true, tool: "hire_worker", stateChanged: true, previewChanges: ["extendedSystems","finance","ledger"], previewDigest: "0efa7da7…"}`.
- The same call without `dry_run` changed the hash (`realStateChanged: true`), proving the mutation was real and only isolated in the preview.
- `lay_up_machine` with `dry_run: true`: live state hash unchanged (`liveStateUnchanged: true`).
- `advance_one_day` with `dry_run: true`: live clock unchanged (`clockUnchanged: true`).

From `probes/probe-settlement.seed1.out`: the dry-run `hire_worker` step leaves the hash equal to the pre-call hash (`dryRunNeverMutated: true`), and locks/failures also leave it unchanged.

## What works

- `structuredClone` isolation holds across all probed mutation tools.
- `previewDigest` and `previewChanges` are computed on the preview state and do not leak into live state.

## What is broken or missing

- No live-state leak found. The defects in this area are in preview *fidelity* (stage 6, F1/F2), not wrapper isolation.
- Minor robustness note: `invokeDryRun` passes the original `args` (still containing `dry_run: true`) into the handler on the clone. For handlers that branch on `dry_run` this causes the fidelity failures documented in stage 6, and for handlers that echo unknown args it could leak a `dry_run` field into preview data.

## Fixes

- Strip `dry_run` from the args passed to the handler inside `invokeDryRun` (`src/farmbench/tools/dry-run.ts:33-34`), so the wrapper is the single owner of preview semantics (supports F1).

## Evidence classes

- `docs-verified`, `source-verified`, `runtime-probed` (`probes/probe-dry-run.seed1.out`, `probes/probe-settlement.seed1.out`), `test-verified` (`tests/unit/runner/dry-run-safety.test.ts` — 1 pass).
