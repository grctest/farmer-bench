# Stage 6 — Dry-run invoke

## Question

Does `invokeDryRun` return a faithful preview without side effects?

## Intended contract (docs)

`lat.md/tool-domains.md#Dry run:17`: "[[src/farmbench/tools/dry-run.ts#invokeDryRun]] runs the preview without touching farm state, which lets agents validate plans safely." `DryRunPreview` (`dry-run.ts:13-23`) promises `stateChanged`, `previewDigest`, and `previewChanges` computed from an isolated clone.

## What works

- `invokeDryRun` does isolate the mutation: `const previewState = structuredClone(state)` and `const previewArgs = structuredClone(args)` (`dry-run.ts:34-35`), invokes the tool on the clone (`:36`), and returns the original state (`:56`). The direct `--seed 1` probe on `plant_field` produced `{dryRun:true, code:'OK', stateChanged:true, previewChanges:['finance','ledger','workOrders']}` with `returnedStateIsInput:true` and `liveHashUnchanged:true`.
- The preview is faithful for that tool: the three top-level sections flagged in the preview are exactly the sections a live `plant_field` call mutates, and the live call changed workOrders 0→1 only after the preview. A broader ad-hoc comparison (`buy_machine`, `pay_payroll`, `sell_spot`) showed preview and live codes agreeing (`UNKNOWN_EQUIPMENT`, `VALIDATION_ERROR`, `PHASE_NOT_ALLOWED`) with no live mutation in any preview.
- The digest is a canonical hash of the preview state (`canonicalHash(result.state)`, `:37`), so previews are comparable across runs without exposing the state itself.

## What is broken or missing for an AI agent

- **Preview shape depends on the entry path.** For `advance_one_day`, the dispatcher does not use `invokeDryRun` at all: it hand-builds a preview at `dispatcher.ts:1173-1185` with `previewChanges: []` and `previewDigest: snapshotCached(session).stateHash`. For `rest_until_fit`, a preview returns no preview shape at all (stage 5/F1). An agent cannot rely on one response contract for `dry_run`.
- **Double wrapping misreports the delta.** `invokeDryRun(withDryRun(tool), args+dry_run)` returned `data.dryRun:true` but `stateChanged:false` in an ad-hoc probe, because the inner wrapper already substituted the original state before the outer wrapper hashed it. Not reachable through the registry (which wraps once), but the helper is public (`src/farmbench/public/ops-tools.ts:5`), so an external caller can hit it.
- The `context` argument is not cloned (stage 5), leaving a theoretical non-FarmState side-effect channel.

## Fix

1. Route all `dry_run` handling through `invokeDryRun` (or one shared `dryRunPreview(...)` helper) — remove the ad-hoc `advance_one_day` block and add the `rest_until_fit` guard — so every accepted preview returns the same `DryRunPreview` fields.
2. Make `invokeDryRun` idempotent under double wrapping, e.g. by detecting an already-built `DryRunPreview` in `result.data` and returning it unchanged.
3. Add a `--seed 1` regression test asserting the preview shape and that the live state hash is byte-identical before/after preview for one tool from every dry-run domain.

## Evidence citations

`src/farmbench/tools/dry-run.ts#invokeDryRun:27-57`, `#DryRunPreview:13-23`; `src/farmbench/runner/dispatcher.ts:1173-1185`, `:1263-1294`; `src/farmbench/public/ops-tools.ts:5-7`; probes `probe-dryrun.final.out` (`directPreview`, `dispatcherPreview`, `liveAfterPreview`), `probe-dryrun-mutation.final.out`.
